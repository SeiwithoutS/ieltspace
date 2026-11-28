import test from "node:test";
import assert from "node:assert/strict";
import { createAudioPreloader } from "../src/lib/attempts/audio-preload.ts";

const urls = [
  "https://x/1.mp3",
  "https://x/2.mp3",
  "https://x/3.mp3",
  "https://x/4.mp3",
];

function setup({ stored = [], failing = new Set() } = {}) {
  const fetched = [];
  const store = new Map(stored.map((u) => [u, new Response("cached")]));
  let active = 0;
  let peak = 0;
  const deps = {
    fetch: async (url) => {
      fetched.push(url);
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      active--;
      return new Response("audio", { status: failing.has(url) ? 500 : 200 });
    },
    openCache: async () => ({
      match: async (key) => store.get(key)?.clone(),
      put: async (key, res) => void store.set(key, res),
      keys: async () => [...store.keys()].map((url) => ({ url })),
      delete: async (req) => store.delete(req.url),
    }),
    createUrl: () => "blob:" + Math.random(),
    revokeUrl: () => {},
    sleep: async () => {},
  };
  return { deps, fetched, store, peak: () => peak };
}

test("tải lần lượt các section còn lại, bắt đầu từ section kế tiếp", async () => {
  const t = setup();
  const p = createAudioPreloader(urls, () => {}, t.deps);
  assert.equal(p.source(1), urls[1]);
  await p.preloadOthers(1);
  assert.deepEqual(t.fetched, [urls[2], urls[3], urls[0]]);
  assert.equal(t.peak(), 1);
  assert.match(p.source(2), /^blob:/);
  assert.equal(p.source(1), urls[1]);
});

test("dùng lại cache, không tải lại, và xóa file của đề khác", async () => {
  const t = setup({ stored: [urls[1], "https://x/old.mp3"] });
  const p = createAudioPreloader(urls, () => {}, t.deps);
  await p.preloadOthers(0);
  assert.deepEqual(t.fetched, [urls[2], urls[3]]);
  assert.equal(p.status(1), "ready");
  assert.equal(t.store.has("https://x/old.mp3"), false);
});

test("một file lỗi sau khi thử lại không chặn các file sau", async () => {
  const t = setup({ failing: new Set([urls[1]]) });
  const p = createAudioPreloader(urls, () => {}, t.deps);
  await p.preloadOthers(0);
  assert.equal(t.fetched.filter((u) => u === urls[1]).length, 3);
  assert.equal(p.status(1), "error");
  assert.equal(p.source(1), urls[1]);
  assert.equal(p.status(3), "ready");
});
