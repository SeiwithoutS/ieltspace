import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as pause } from 'node:timers/promises';

Object.assign(process.env, {
  NODE_ENV: 'test', DATABASE_URL: 'postgresql://unused:unused@127.0.0.1:1/unused',
  SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_PUBLISHABLE_KEY: 'fixture',
});
const { startContentCleanup } = await import('../dist/jobs/content-cleanup.js');
const { startCleanupWorker } = await import('../dist/jobs/cleanup-worker.js');

test('Lịch dọn chỉ khởi động và dừng đúng nhóm được bật', async () => {
  const flags = ['ATTEMPT_CLEANUP_WORKER_ENABLED','SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED','VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED'];
  for (const mask of [0, 1, 2, 4, 7]) {
    const settings = Object.fromEntries(flags.map((key, i) => [key, !!(mask & (1 << i))]));
    const started = [], stopped = [];
    const fake = Object.fromEntries(flags.map(key => [key, () => {
      started.push(key);
      return async () => { stopped.push(key); };
    }]));
    const stop = startContentCleanup(settings, fake);
    assert.deepEqual(started, flags.filter(key => settings[key]));
    await stop();
    assert.deepEqual(stopped, started);
  }
});

test('Dọn thử lại sau lỗi, không chồng lượt và không chạy lại sau khi dừng', async () => {
  let runs = 0, active = 0, peak = 0;
  let notify;
  const second = new Promise(resolve => { notify = resolve; });
  const stop = startCleanupWorker(async () => {
    peak = Math.max(peak, ++active);
    runs++;
    if (runs === 2) notify();
    await pause(25);
    active--;
    return { failed: runs === 1 ? 1 : 0 };
  }, 5, 'Fixture');
  const deadline = setTimeout(() => notify(), 2000);
  await second;
  clearTimeout(deadline);
  await stop();
  assert.equal(active, 0);
  await pause(35);
  assert.equal(runs, 2);
  assert.equal(peak, 1);
});

test('Khởi động lại nhận ngay việc dở dang, dừng giữa hai lần không chạy trùng', async () => {
  const pending = new Set(['fixture']);
  let attempts = 0;
  const run = async () => {
    if (pending.size && ++attempts === 1) return { failed: 1 };
    pending.clear();
    return { failed: 0 };
  };
  const runUntilShutdown = async () => {
    const stop = startCleanupWorker(run, 3_600_000, 'Fixture');
    await stop();
  };
  await runUntilShutdown();
  assert.equal(pending.size, 1);
  await runUntilShutdown();
  assert.equal(pending.size, 0);
  await runUntilShutdown();
  assert.equal(attempts, 2);
});
