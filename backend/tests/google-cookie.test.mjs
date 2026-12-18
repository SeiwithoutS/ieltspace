import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';

const origin = 'https://web.example.org';
const callback = 'https://api.example.net/api/auth/google/callback';
Object.assign(process.env, {
  NODE_ENV: 'production',
  RENDER: 'true',
  COOKIE_SAME_SITE: 'none',
  FRONTEND_ORIGIN: origin,
  AUTH_GOOGLE_CALLBACK_URL: callback,
  AUTH_EMAIL_REDIRECT_URL: origin + '/login',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'test-key',
  DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test',
});

const { app } = await import('../dist/app.js');

test('Render limits login by the nearest forwarded client, ignoring earlier addresses', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const login = `http://127.0.0.1:${server.address().port}/api/auth/login`;
  async function remaining(chain) {
    const response = await fetch(login, { method: 'POST',
      headers: { Origin: origin, 'X-Forwarded-For': chain, 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 400);
    return response.headers.get('ratelimit')?.match(/remaining=(\d+)/)?.[1];
  }
  assert.equal(await remaining('192.0.2.9, 198.51.100.1'), '19');
  assert.equal(await remaining('192.0.2.8, 198.51.100.1'), '18');
  assert.equal(await remaining('198.51.100.2'), '19');
});

test('Google OAuth across sites sets and clears a secure PKCE cookie', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const google = `http://127.0.0.1:${server.address().port}/api/auth/google`;
  const start = await fetch(google, { method: 'POST', headers: { Origin: origin } });
  assert.equal(start.status, 200);
  assert.equal(start.headers.get('access-control-allow-origin'), origin);
  assert.equal(start.headers.get('access-control-allow-credentials'), 'true');
  const url = new URL((await start.json()).url);
  assert.equal(url.searchParams.get('redirect_to'), callback);
  assert.ok(url.searchParams.has('code_challenge'));
  const failed = await fetch(google + '/callback?code=synthetic', { redirect: 'manual' });
  assert.equal(failed.status, 303);
  assert.equal(failed.headers.get('location'), origin + '/login?auth_error=invalid_oauth_callback');
  for (const response of [start, failed]) {
    const [pair, ...attributes] = response.headers.get('set-cookie').split('; ');
    assert.equal(pair.split('=')[0], 'ielts_google_pkce');
    for (const attribute of ['Path=/api/auth/google', 'HttpOnly', 'Secure', 'SameSite=None']) {
      assert.ok(attributes.includes(attribute), attribute);
    }
  }
});
