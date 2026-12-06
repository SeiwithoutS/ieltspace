import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

process.env.FRONTEND_ORIGIN = 'http://localhost:3000';
process.env.AUTH_EMAIL_REDIRECT_URL = 'http://localhost:3000/login';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-key';
process.env.DATABASE_URL = 'postgresql://unused:unused@localhost:1/unused';
const { decodeSpeakingPcm, summarizeAzureSegments } = await import('../dist/integrations/ai/azure-speaking-assessment.js');
const ffmpeg = createRequire(import.meta.url)('ffmpeg-static');

test('giải mã mẫu WAV, WebM/Opus và MP4/AAC về PCM 16 kHz mono', async () => {
  const wav = await readFile(new URL('./fixtures/speaking-en-us-sample.wav', import.meta.url));
  const signal = new AbortController().signal;
  const pcm = await decodeSpeakingPcm(wav, signal);
  assert.equal(pcm.length / 32_000, 8.74);
  for (const format of [
    ['-c:a', 'libopus', '-f', 'webm'],
    ['-c:a', 'aac', '-movflags', 'frag_keyframe+empty_moov', '-f', 'mp4'],
  ]) {
    const encoded = spawnSync(ffmpeg, ['-loglevel', 'error', '-i', 'pipe:0', ...format, 'pipe:1'], { input: wav, windowsHide: true });
    assert.equal(encoded.status, 0, encoded.stderr?.toString());
    const decoded = await decodeSpeakingPcm(encoded.stdout, signal);
    assert.ok(Math.abs(decoded.length - pcm.length) / 32_000 < 0.25);
  }
  await assert.rejects(decodeSpeakingPcm(Buffer.from('invalid audio'), signal), { code: 'AUDIO_UNUSABLE' });
});

test('giữ điểm thang 100 và mốc thật khi nhận một hoặc nhiều đoạn', () => {
  const first = { pronunciation: 78.5, fluency: 81.25, startMs: 100, endMs: 4100 };
  const second = { pronunciation: 88, fluency: 90, startMs: 5000, endMs: 6000 };
  assert.equal(summarizeAzureSegments([]), null);
  assert.deepEqual(summarizeAzureSegments([first]), first);
  assert.deepEqual(summarizeAzureSegments([first, second]), { ...first, pronunciation: 80.4, fluency: 83 });
});
