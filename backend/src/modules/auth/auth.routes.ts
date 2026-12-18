import { createGoogleOAuthClient, hasGoogleVerifier, clearGoogleVerifier } from "../../lib/supabase-oauth.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Session } from "@supabase/supabase-js";

import { env } from "../../config.js";
import { createAuthClient } from "../../lib/supabase.js";
import {
  findActiveUser,
  invalidateUserCache,
  requireFreshAuth,
  requireRole,
} from "../../middleware/auth.js";
import { asyncHandler, HttpError } from "../../utils/http.js";
import { profileRouter } from './profile.routes.js';
import { recordLogin } from './login-history.js';
import { authenticatorCode, authenticatorFailure, readAuthenticator, verifiedTotp, verifyAuthenticator } from './authenticator.js';
import { RECOVERY_COOKIE, readRecoveryCookie, recoveryCookieOptions, setRecoveryCookie,
  REFRESH_COOKIE, setRefreshCookie, clearRefreshCookie } from './session-cookie.js';

export const authRouter = Router();

function sessionResponse(session: Pick<Session, 'access_token' | 'expires_at' | 'expires_in' | 'token_type'>) {
  return {
    accessToken: session.access_token,
    expiresAt: session.expires_at,
    expiresIn: session.expires_in,
    tokenType: session.token_type,
  };
}

function throwAuthUnavailable(error: { status?: number }) {
  if (!error.status || error.status >= 500) {
    throw new HttpError(
      503,
      "AUTH_UNAVAILABLE",
      "Dịch vụ xác thực tạm thời không khả dụng."
    );
  }

  if (error.status === 429) {
    throw new HttpError(
      429,
      "AUTH_RATE_LIMITED",
      "Có quá nhiều yêu cầu. Vui lòng thử lại sau."
    );
  }
}

// Các endpoint xác thực không được cache.
authRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Origin check cho các thao tác thay đổi phiên.
// CORS một mình không phải cơ chế chống CSRF.
authRouter.use((req, _res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    if (req.headers.origin !== env.FRONTEND_ORIGIN) {
      return next(
        new HttpError(
          403,
          "INVALID_ORIGIN",
          "Nguồn gửi yêu cầu không được phép."
        )
      );
    }
  }

  next();
});

const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Có quá nhiều yêu cầu. Vui lòng thử lại sau.",
    },
  },
});

const emailSchema = z.string().trim().email().max(254).transform(value => value.toLowerCase());
const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(2).max(100),
}).strict();

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
}).strict();
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { message: 'Có quá nhiều yêu cầu khôi phục. Vui lòng thử lại sau.' },
});
const verificationLimiter = rateLimit({
  windowMs: 60_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { message: 'Có quá nhiều yêu cầu xác minh. Vui lòng thử lại sau.' },
});

authRouter.post('/resend-verification', verificationLimiter, asyncHandler(async (req, res) => {
  const input = z.object({ email: emailSchema }).strict().safeParse(req.body);
  if (!input.success) throw new HttpError(400, 'INVALID_EMAIL', 'Địa chỉ email không hợp lệ.');
  const { error } = await createAuthClient().auth.resend({
    type: 'signup',
    email: input.data.email,
    options: { emailRedirectTo: env.AUTH_EMAIL_REDIRECT_URL },
  });
  if (error) {
    throwAuthUnavailable(error);
    if (error.code !== 'user_not_found' && error.code !== 'email_already_confirmed') {
      throw new HttpError(400, 'VERIFICATION_RESEND_FAILED', 'Chưa thể gửi yêu cầu xác minh. Vui lòng thử lại.');
    }
  }
  res.status(202).json({ message: 'Đã tiếp nhận yêu cầu. Nếu email còn chờ xác minh, hãy kiểm tra hộp thư.' });
}));
authRouter.post('/forgot-password', recoveryLimiter, asyncHandler(async (req, res) => {
  const { email } = z.object({ email: z.string().trim().email().max(254).transform(value => value.toLowerCase()) }).strict().parse(req.body);
  const { error } = await createAuthClient().auth.resetPasswordForEmail(email, {
    redirectTo: new URL('/reset-password', env.FRONTEND_ORIGIN).toString(),
  });
  if (error) {
    console.warn('Password recovery request failed', { code: error.code, status: error.status });
    throwAuthUnavailable(error);
  }
  res.status(202).json({ message: 'Nếu email có trong hệ thống, bạn sẽ nhận được liên kết đặt lại trong vài phút.' });
}));

authRouter.post('/reset-password', recoveryLimiter, asyncHandler(async (req, res) => {
  const input = z.object({
    tokenHash: z.string().min(1).max(2048), password: z.string().min(8).max(128), code: authenticatorCode.optional(),
  }).strict().parse(req.body);
  const continuation = readRecoveryCookie(req.cookies[RECOVERY_COOKIE], input.tokenHash);
  const client = createAuthClient(continuation || undefined);
  let factor;
  if (continuation) {
    const { data, error } = await client.auth.getUser(continuation);
    if (error) throwAuthUnavailable(error);
    factor = verifiedTotp(data.user);
    if (!factor) {
      res.clearCookie(RECOVERY_COOKIE, recoveryCookieOptions);
      throw new HttpError(400, 'INVALID_RECOVERY', 'Liên kết hết hạn hoặc đã được sử dụng. Hãy yêu cầu liên kết mới.');
    }
  } else {
    const verified = await client.auth.verifyOtp({ token_hash: input.tokenHash, type: 'recovery' });
    if (verified.error) {
      throwAuthUnavailable(verified.error);
      throw new HttpError(400, 'INVALID_RECOVERY', 'Liên kết hết hạn hoặc đã được sử dụng. Hãy yêu cầu liên kết mới.');
    }
    if (!verified.data.session) throw new HttpError(400, 'INVALID_RECOVERY', 'Liên kết không hợp lệ.');
    factor = verifiedTotp(verified.data.user);
    if (factor) {
      setRecoveryCookie(res, input.tokenHash, verified.data.session.access_token);
    }
  }
  if (factor) {
    if (!input.code) throw new HttpError(403, 'AUTHENTICATOR_REQUIRED', 'Hãy nhập mã 6 số từ Google Authenticator.');
    await verifyAuthenticator(client, factor.id, input.code);
    res.clearCookie(RECOVERY_COOKIE, recoveryCookieOptions);
  }
  let updated = false;
  let revoked = false;
  try {
    const { error } = await client.auth.updateUser({ password: input.password });
    if (error) {
      throwAuthUnavailable(error);
      throw new HttpError(400, 'RESET_FAILED', 'Không thể đổi mật khẩu. Kiểm tra yêu cầu độ mạnh mật khẩu và yêu cầu liên kết mới.');
    }
    updated = true;
  } finally {
    // Cleanup errors must not hide the result of the password update.
    try {
      const { error } = await client.auth.signOut({ scope: updated ? 'global' : 'local' });
      revoked = !error;
      if (error) console.warn('Recovery session cleanup failed', { code: error.code, status: error.status });
    } catch {
      console.warn('Recovery session cleanup unavailable');
    }
  }
  clearRefreshCookie(res);
  res.json({ message: revoked
    ? 'Mật khẩu đã được cập nhật. Hãy đăng nhập bằng mật khẩu mới.'
    : 'Mật khẩu đã được cập nhật, nhưng chưa xác nhận được việc thu hồi các phiên cũ. Hãy đăng nhập lại và kiểm tra các thiết bị đang sử dụng tài khoản.' });
}));
authRouter.post(
  "/register",
  credentialLimiter,
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const supabase = createAuthClient();

    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName,
        },
        emailRedirectTo: env.AUTH_EMAIL_REDIRECT_URL,
      },
    });

    if (error) {
      throwAuthUnavailable(error);

      throw new HttpError(
        400,
        "REGISTRATION_FAILED",
        "Không thể hoàn tất đăng ký. Kiểm tra thông tin hoặc thử lại sau."
      );
    }

    // Ví dụ này chủ động yêu cầu đăng nhập riêng sau đăng ký.
    // Nếu project vô tình tắt xác minh email và trả session,
    // không giữ session đó trên server.
    if (data.session) {
      const { error: logoutError } = await supabase.auth.signOut({
        scope: "local",
      });

      if (logoutError) {
        throw new HttpError(
          503,
          "AUTH_UNAVAILABLE",
          "Chưa thể hoàn tất xử lý phiên đăng ký."
        );
      }
    }

    // Không trả thông báo khẳng định email đã tồn tại hay chưa.
    res.status(202).json({
      message:
        "Nếu thông tin đủ điều kiện đăng ký, hãy kiểm tra email để xác minh tài khoản rồi đăng nhập.",
    });
  })
);
authRouter.post(
  "/login",
  credentialLimiter,
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const supabase = createAuthClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error) {
      throwAuthUnavailable(error);

      if (error.code === 'email_not_confirmed') {
        throw new HttpError(403, 'EMAIL_NOT_VERIFIED', 'Email chưa được xác minh.');
      }
      throw new HttpError(
        401,
        "LOGIN_FAILED",
        "Không thể đăng nhập. Kiểm tra email, mật khẩu và trạng thái xác minh email."
      );
    }

    if (!data.user || !data.session) {
      throw new HttpError(
        401,
        "LOGIN_FAILED",
        "Không thể tạo phiên đăng nhập."
      );
    }

    try {
      invalidateUserCache(data.user.id);
      const user = await findActiveUser(data.user.id, true);
      await recordLogin(user.id, data.session.access_token, 'PASSWORD');

      setRefreshCookie(res, data.session.refresh_token);

      res.json({
        user,
        session: sessionResponse(data.session),
      });
    } catch (error) {
      // Auth có thể chấp nhận mật khẩu nhưng tài khoản nghiệp vụ
      // đang LOCKED hoặc DELETED. Không trao session cho frontend.
      await supabase.auth.signOut({ scope: "local" });
      clearRefreshCookie(res);

      throw error;
    }
  })
);
authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies[REFRESH_COOKIE];

    if (typeof refreshToken !== "string" || !refreshToken) {
      throw new HttpError(
        401,
        "NO_SESSION",
        "Không có phiên đăng nhập."
      );
    }

    const supabase = createAuthClient();

    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      // Lỗi dịch vụ không đồng nghĩa token đã hết hiệu lực.
      throwAuthUnavailable(error);

      clearRefreshCookie(res);

      throw new HttpError(
        401,
        "SESSION_EXPIRED",
        "Phiên đăng nhập đã hết hiệu lực."
      );
    }

    if (!data.user || !data.session) {
      clearRefreshCookie(res);

      throw new HttpError(
        401,
        "SESSION_EXPIRED",
        "Không thể làm mới phiên đăng nhập."
      );
    }

    invalidateUserCache(data.user.id);
    let user;
    try {
      user = await findActiveUser(data.user.id, true);
    } catch (error) {
      if (error instanceof HttpError && error.statusCode === 403) {
        clearRefreshCookie(res);
        await supabase.auth.signOut({ scope: "local" });
        throw error;
      }
      // Supabase đã xoay token. Giữ cookie để thử lại khi DB phục hồi, chưa cấp phiên cho trình duyệt.
      setRefreshCookie(res, data.session.refresh_token);
      throw new HttpError(503, "AUTH_UNAVAILABLE", "Chưa thể kiểm tra hồ sơ. Vui lòng thử lại.");
    }
    setRefreshCookie(res, data.session.refresh_token);
    res.json({ user, session: sessionResponse(data.session) });
  })
);
authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies[REFRESH_COOKIE];

    if (typeof refreshToken !== "string" || !refreshToken) {
      clearRefreshCookie(res);
      res.status(204).send();
      return;
    }

    const supabase = createAuthClient();

    // Nạp phiên từ refresh token để đăng xuất đúng phiên này.
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      // Nếu Auth đang lỗi hoặc bị giới hạn, không tuyên bố
      // đã thu hồi phiên thành công.
      throwAuthUnavailable(error);

      clearRefreshCookie(res);

      if (error.status === 400 || error.status === 401) {
        // Phiên không còn làm mới được.
        res.status(204).send();
        return;
      }

      throw new HttpError(
        502,
        "LOGOUT_FAILED",
        "Chưa thể xác nhận việc thu hồi phiên."
      );
    }

    if (!data.session) {
      clearRefreshCookie(res);
      res.status(204).send();
      return;
    }

    // Xóa hồ sơ đang lưu tạm của người dùng này (cache 60 giây trong requireAuth).
    invalidateUserCache(data.session.user.id);

    // Giữ token mới để có thể thử lại nếu signOut lỗi.
    setRefreshCookie(res, data.session.refresh_token);

    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });

    if (signOutError) {
      throw new HttpError(
        503,
        "LOGOUT_FAILED",
        "Chưa thể thu hồi phiên. Vui lòng thử lại."
      );
    }

    clearRefreshCookie(res);
    res.status(204).send();
  })
);
authRouter.get(
  "/me",
  requireFreshAuth,
  (req, res) => {
    res.json({
      user: req.appUser,
    });
  }
);

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
  code: authenticatorCode.optional(),
}).strict();

authRouter.get('/me/authenticator', requireFreshAuth, requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const { user } = await readAuthenticator(req);
  res.json({ enabled: Boolean(verifiedTotp(user)) });
}));

authRouter.post('/me/authenticator/enroll', credentialLimiter, requireFreshAuth, requireRole('ADMIN'), asyncHandler(async (req, res) => {
  if (req.appUser!.must_change_password) {
    throw new HttpError(409, 'TEMPORARY_PASSWORD', 'Hãy đổi mật khẩu tạm trước khi thiết lập Google Authenticator.');
  }
  const { client, user } = await readAuthenticator(req);
  if (verifiedTotp(user)) throw new HttpError(409, 'AUTHENTICATOR_EXISTS', 'Tài khoản đã bật Google Authenticator.');
  for (const factor of user.factors ?? []) {
    if (factor.factor_type !== 'totp' || factor.status !== 'unverified' || factor.friendly_name !== 'IELTSpace') continue;
    const { error } = await client.auth.mfa.unenroll({ factorId: factor.id });
    if (error && error.code !== 'mfa_factor_not_found') authenticatorFailure(error, 'Chưa thể tạo mã QR mới. Vui lòng thử lại.');
  }
  const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'IELTSpace', issuer: 'IELTSpace' });
  if (error) authenticatorFailure(error, 'Chưa thể thiết lập Google Authenticator. Vui lòng thử lại.');
  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, '');
  res.status(201).json({ factorId: data.id, qrCode: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') });
}));

authRouter.post('/me/authenticator/verify', credentialLimiter, requireFreshAuth, requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const input = z.object({ factorId: z.string().uuid(), code: authenticatorCode }).strict().parse(req.body);
  if (req.appUser!.must_change_password) {
    throw new HttpError(409, 'TEMPORARY_PASSWORD', 'Hãy đổi mật khẩu tạm trước khi thiết lập Google Authenticator.');
  }
  const { client, user } = await readAuthenticator(req);
  const pending = user.factors?.some(factor => factor.id === input.factorId && factor.factor_type === 'totp'
    && factor.status === 'unverified' && factor.friendly_name === 'IELTSpace');
  if (!pending || verifiedTotp(user)) {
    throw new HttpError(409, 'AUTHENTICATOR_SETUP_CHANGED', 'Mã QR không còn hiệu lực. Hãy tải lại cài đặt xác thực.');
  }
  const session = await verifyAuthenticator(client, input.factorId, input.code);
  setRefreshCookie(res, session.refresh_token);
  res.json({ user: req.appUser, session: sessionResponse(session) });
}));

async function getPasswordAccount(accessToken: string, authUserId: string | null) {
  const { data, error } = await createAuthClient().auth.getUser(accessToken);
  if (error) throwAuthUnavailable(error);
  if (!data.user || data.user.id !== authUserId) {
    throw new HttpError(401, 'INVALID_TOKEN', 'Vui lòng đăng nhập lại.');
  }
  return data.user;
}

function usesGoogle(user: Awaited<ReturnType<typeof getPasswordAccount>>) {
  return user.identities?.some(identity => identity.provider === 'google') === true;
}

authRouter.get('/me/password-options', requireFreshAuth, asyncHandler(async (req, res) => {
  const user = await getPasswordAccount(req.accessToken!, req.appUser!.auth_user_id);
  res.json({ google: usesGoogle(user), canSendSetupEmail: Boolean(user.email && user.email_confirmed_at), authenticator: Boolean(verifiedTotp(user)) });
}));

authRouter.post('/me/password/setup', recoveryLimiter, requireFreshAuth, asyncHandler(async (req, res) => {
  const user = await getPasswordAccount(req.accessToken!, req.appUser!.auth_user_id);
  if (!usesGoogle(user) || !user.email || !user.email_confirmed_at) {
    throw new HttpError(403, 'PASSWORD_SETUP_UNAVAILABLE', 'Tài khoản hiện chưa thể nhận liên kết thiết lập mật khẩu.');
  }
  const { error } = await createAuthClient().auth.resetPasswordForEmail(user.email, {
    redirectTo: new URL('/reset-password', env.FRONTEND_ORIGIN).toString(),
  });
  if (error) {
    throwAuthUnavailable(error);
    throw new HttpError(400, 'PASSWORD_SETUP_FAILED', 'Chưa gửi được liên kết. Vui lòng thử lại sau.');
  }
  res.status(202).json({ message: 'Hãy kiểm tra email đã xác minh để mở liên kết đặt mật khẩu.' });
}));

authRouter.post('/me/password', credentialLimiter, requireFreshAuth, asyncHandler(async (req, res) => {
  const input = changePasswordSchema.safeParse(req.body);
  if (!input.success) throw new HttpError(400, 'INVALID_PASSWORD', 'Mật khẩu mới phải có từ 8 đến 128 ký tự.');
  const { currentPassword, newPassword, code } = input.data;
  if (currentPassword === newPassword) throw new HttpError(400, 'SAME_PASSWORD', 'Hãy chọn mật khẩu khác mật khẩu hiện tại.');
  const user = await getPasswordAccount(req.accessToken!, req.appUser!.auth_user_id);
  if (!user.email || !user.email_confirmed_at) {
    throw new HttpError(403, 'EMAIL_NOT_VERIFIED', 'Vui lòng xác minh email trước khi đổi mật khẩu.');
  }
  const factor = verifiedTotp(user);
  if (factor && !code) throw new HttpError(403, 'AUTHENTICATOR_REQUIRED', 'Hãy nhập mã 6 số từ Google Authenticator.');

  // A fresh, separate session verifies the current password even if the Auth setting is off.
  const client = createAuthClient();
  const { data, error } = await client.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (error) throwAuthUnavailable(error);
  let updated = false;
  let revoked = false;
  try {
    if (error || !data.session || data.user?.id !== user.id) {
      throw new HttpError(400, 'CURRENT_PASSWORD_INVALID', 'Mật khẩu hiện tại không đúng.');
    }
    if (factor && code) await verifyAuthenticator(client, factor.id, code);
    const result = await client.auth.updateUser({ password: newPassword, current_password: currentPassword });
    if (result.error) {
      throwAuthUnavailable(result.error);
      if (result.error.code === 'invalid_credentials') {
        throw new HttpError(400, 'CURRENT_PASSWORD_INVALID', 'Mật khẩu hiện tại không đúng.');
      }
      throw new HttpError(400, 'PASSWORD_CHANGE_FAILED', 'Chưa đổi được mật khẩu. Hãy kiểm tra yêu cầu độ mạnh mật khẩu.');
    }
    updated = true;
  } finally {
    if (data.session) {
      try {
        const { error: cleanupError } = await client.auth.signOut({ scope: updated ? 'global' : 'local' });
        revoked = !cleanupError;
        if (cleanupError) console.warn('Password change session cleanup failed', { code: cleanupError.code, status: cleanupError.status });
      } catch {
        console.warn('Password change session cleanup unavailable');
      }
    }
  }
  invalidateUserCache(user.id);
  clearRefreshCookie(res);
  res.json({ message: revoked
    ? 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.'
    : 'Đã đổi mật khẩu. Chưa xác nhận thu hồi các phiên cũ. Hãy đăng nhập lại và kiểm tra những thiết bị đang dùng tài khoản.' });
}));

authRouter.use('/me', profileRouter);

authRouter.post(
  "/google",
  credentialLimiter,
  asyncHandler(async (req, res) => {
    const supabase = createGoogleOAuthClient(req, res);

    const { data, error } =
      await supabase.auth.signInWithOAuth({
        provider: "google",

        options: {
          redirectTo: env.AUTH_GOOGLE_CALLBACK_URL,

          // Backend chỉ lấy URL, frontend thực hiện điều hướng.
          skipBrowserRedirect: true,

          queryParams: {
            prompt: "select_account",
          },
        },
      });

    if (error || !data.url) {
      clearGoogleVerifier(res);

      throw new HttpError(
        502,
        "GOOGLE_LOGIN_START_FAILED",
        "Không thể bắt đầu đăng nhập Google."
      );
    }

    res.json({
      url: data.url,
    });
  })
);

authRouter.get(
  "/google/callback",
  asyncHandler(async (req, res) => {
    res.setHeader("Referrer-Policy", "no-referrer");

    const frontendLoginURL = new URL(
      "/login",
      env.FRONTEND_ORIGIN
    );

    function redirectFailure(
      reason: string
    ) {
      clearGoogleVerifier(res);

      frontendLoginURL.searchParams.set(
        "auth_error",
        reason
      );

      res.redirect(
        303,
        frontendLoginURL.toString()
      );
    }

    // Người dùng từ chối hoặc nhà cung cấp trả lỗi.
    if (typeof req.query.error === "string") {
      redirectFailure("google_login_failed");
      return;
    }

    const code = req.query.code;

    if (
      typeof code !== "string" ||
      !code ||
      !hasGoogleVerifier(req)
    ) {
      redirectFailure("invalid_oauth_callback");
      return;
    }

    const supabase = createGoogleOAuthClient(req, res);

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(code);

    clearGoogleVerifier(res);

    if (
      error ||
      !data.user ||
      !data.session
    ) {
      redirectFailure("google_login_failed");
      return;
    }

    try {
      // Kiểm tra hồ sơ, ACTIVE/LOCKED/DELETED.
      invalidateUserCache(data.user.id);
      const user = await findActiveUser(data.user.id, true);
      await recordLogin(user.id, data.session.access_token, 'GOOGLE');
    } catch (error) {
      const { error: signOutError } =
        await supabase.auth.signOut({
          scope: "local",
        });

      if (signOutError) {
        console.warn(
          "OAuth session cleanup failed",
          {
            code: signOutError.code,
          }
        );
      }

      // Không log token, code hoặc toàn bộ callback URL.
      redirectFailure(
        error instanceof HttpError &&
        error.statusCode === 403
          ? "account_unavailable"
          : "google_login_failed"
      );

      return;
    }

    // Dùng lại hàm setRefreshCookie trong auth.routes.ts.
    setRefreshCookie(
      res,
      data.session.refresh_token
    );

    const frontendCallbackURL = new URL(
      "/auth/callback",
      env.FRONTEND_ORIGIN
    );

    // Không đưa access token/refresh token lên URL.
    res.redirect(
      303,
      frontendCallbackURL.toString()
    );
  })
);
