import assert from 'node:assert/strict';
import test from 'node:test';

const routes = [
  '/exam-sets',
  '/exam-sets/practice-items?skill=READING',
  '/exam-sets/practice-items?skill=LISTENING',
  '/vocabulary/sets/recent',
  '/samples?pageSize=4',
];

test('Landing public APIs can read the configured database concurrently', {
  skip: process.env.TEST_LANDING_POOL !== '1',
  timeout: 60_000,
}, async () => {
  const { app } = await import('../dist/app.js');
  const { prisma } = await import('../dist/lib/prisma.js');
  // Start only the HTTP app so background workers cannot modify the test database.
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const burst = Array.from({ length: 3 }, () => routes).flat();
    const results = await Promise.all(burst.map(async path => {
      const response = await fetch(base + path, { signal: AbortSignal.timeout(30_000) });
      await response.arrayBuffer();
      return [path, response.status];
    }));
    assert.deepEqual(results, burst.map(path => [path, 200]));
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await prisma.$disconnect();
  }
});
