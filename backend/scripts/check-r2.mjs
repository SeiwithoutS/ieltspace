import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { env } from '../dist/config.js';
import { r2Bucket, r2Configured, R2StorageError } from '../dist/integrations/storage/r2-storage.js';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2kAAAAASUVORK5CYII=', 'base64');

async function check(label, bucket) {
  const key = `_storage-check/${randomUUID()}.png`;
  try {
    await bucket.put(key, png, 'image/png');
    const signed = await bucket.signedReadUrl(key, 60);
    const unsigned = new URL(signed);
    unsigned.search = '';
    const direct = await fetch(unsigned, { signal: AbortSignal.timeout(10_000), redirect: 'error' });
    await direct.body?.cancel();
    assert.ok([400, 401, 403, 404].includes(direct.status), 'Unsigned read was not denied');
    const read = await fetch(signed, { signal: AbortSignal.timeout(10_000), redirect: 'error' });
    assert.equal(read.status, 200, 'Signed read failed');
    assert.equal(read.headers.get('content-type'), 'image/png');
    assert.ok(png.equals(Buffer.from(await read.arrayBuffer())), 'Object contents differ');
  } finally {
    await bucket.remove(key);
  }
  const afterDeletion = await fetch(await bucket.signedReadUrl(key, 60), { signal: AbortSignal.timeout(10_000), redirect: 'error' });
  await afterDeletion.body?.cancel();
  assert.equal(afterDeletion.status, 404, 'Temporary object was not removed');
  console.log(`${label}: upload, private read, signed download and cleanup passed`);
}

if (!r2Configured || !process.argv.includes('--write-temporary-objects')) {
  console.error('Configure R2 credentials and pass --write-temporary-objects to verify the configured buckets.');
  process.exitCode = 1;
} else {
  for (const [label, name] of [['avatars', env.R2_AVATAR_BUCKET], ['vocabulary', env.R2_VOCABULARY_BUCKET]]) {
    if (!name) continue;
    try {
      await check(label, r2Bucket(name));
    } catch (error) {
      const details = error instanceof R2StorageError ? error.message : error.code || error.cause?.code || error.name;
      console.error(`${label}: ${details}`);
      process.exitCode = 1;
    }
  }
}
