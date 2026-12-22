import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.window = new EventTarget();
const auth = await import('../src/lib/auth/auth.ts');
const { apiFetch } = await import('../src/lib/shared/api.ts');

const session = (id, token = 'fixture') => Response.json({
  user: { id, role: 'LEARNER' }, session: { accessToken: token, expiresIn: 3600 },
});
const denied = () => Response.json({ code: 'SESSION_EXPIRED' }, { status: 401 });
const expiring = 'a.' + btoa(JSON.stringify({ exp: 1 })) + '.b';

function mockSession(t, handler) {
  t.mock.method(globalThis, 'fetch', handler);
  t.after(async () => {
    t.mock.method(globalThis, 'fetch', denied);
    await auth.refresh().catch(() => {});
  });
}

test('Giữ lỗi thật và chi tiết khi gửi lại sau 401', async t => {
  for (const status of [409, 503, 0]) {
    let calls = 0;
    mockSession(t, async (url, init) => {
      if (url.endsWith('/auth/login')) return session('a');
      if (url.endsWith('/auth/refresh')) return session('a', 'renewed');
      if (++calls === 1) return denied();
      assert.equal(init.headers.Authorization, 'Bearer renewed');
      if (!status) throw new TypeError('offline');
      return Response.json({ code: 'FIXTURE', details: { revision: 3 } }, { status });
    });
    await auth.login('a@example.test', 'fixture');
    await assert.rejects(apiFetch('/save', { method: 'POST' }), status
      ? { status, code: 'FIXTURE', details: { revision: 3 } }
      : { status: 0, code: 'NETWORK_ERROR' });
    assert.equal(calls, 2);
  }
});

for (const proactive of [true, false]) {
  test('Không gửi bài sang tài khoản khác khi làm mới ' + (proactive ? 'sớm' : 'sau 401'), async t => {
    let writes = 0;
    mockSession(t, async url => {
      if (url.endsWith('/auth/login')) return session('a', proactive ? expiring : 'original');
      if (url.endsWith('/auth/refresh')) return session('b', 'different');
      writes++;
      return denied();
    });
    await auth.login('a@example.test', 'fixture');
    await assert.rejects(apiFetch('/save', { method: 'POST' }), { status: 401 });
    assert.equal(writes, proactive ? 0 : 1);
    assert.equal(auth.getAuthUser(), null);
  });
}

test('Không gửi token cũ nếu làm mới sớm báo tài khoản bị khóa', async t => {
  let sent = false;
  mockSession(t, async url => {
    if (url.endsWith('/auth/login')) return session('a', expiring);
    if (url.endsWith('/auth/refresh')) return Response.json({ code: 'ACCOUNT_UNAVAILABLE' }, { status: 403 });
    sent = true;
    return Response.json({});
  });
  await auth.login('a@example.test', 'fixture');
  await assert.rejects(apiFetch('/save', { method: 'POST' }), { status: 403 });
  assert.equal(sent, false);
});

test('Đăng xuất từ tab khác chặn phản hồi làm mới còn đang chờ', async t => {
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  mockSession(t, async url => url.endsWith('/auth/login') ? session('a') : pending);
  await auth.login('a@example.test', 'fixture');
  const stop = auth.listenForLogout();
  t.after(stop);
  const signal = id => window.dispatchEvent(Object.assign(new Event('storage'), {
    key: 'ieltspace-logout', newValue: JSON.stringify({ userId: id }),
  }));
  const refreshing = auth.refresh();
  signal('other');
  assert.equal(auth.getAuthUser().id, 'a');
  signal('a');
  signal('a');
  complete(session('a'));
  await assert.rejects(refreshing, { status: 401 });
  assert.equal(auth.getAuthUser(), null);
  assert.equal(auth.getAccessToken(), '');
});
