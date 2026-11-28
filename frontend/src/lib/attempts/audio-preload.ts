/**
 * Tải trước audio các section Listening.
 *
 * Section đang nghe phát thẳng từ URL (trình duyệt tải theo đoạn, bắt đầu ngay). Các section còn lại
 * được tải lần lượt từng file bằng fetch ưu tiên thấp để không giành băng thông, giữ thành blob URL
 * và cất vào Cache Storage để F5 hay vào lại bài không phải tải lại.
 */
export type PreloadStatus = "idle" | "loading" | "ready" | "error";

export interface PreloadCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
  keys(): Promise<readonly Request[]>;
  delete(request: Request): Promise<boolean>;
}

export interface PreloadDeps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  openCache: () => Promise<PreloadCache | null>;
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  sleep: (ms: number) => Promise<void>;
}

const CACHE_NAME = "ieltspace-exam-audio-v1";
const RETRY_DELAYS = [2000, 6000];

const browserDeps: PreloadDeps = {
  fetch: (url, init) => fetch(url, init),
  openCache: async () => {
    try {
      return typeof caches === "undefined"
        ? null
        : await caches.open(CACHE_NAME);
    } catch {
      return null;
    }
  },
  createUrl: (blob) => URL.createObjectURL(blob),
  revokeUrl: (url) => URL.revokeObjectURL(url),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** Khóa cache bỏ phần query để URL có chữ ký (nếu đổi sang sau này) vẫn trúng cache. */
export function cacheKey(url: string): string {
  return url.split("?")[0];
}

export function createAudioPreloader(
  urls: (string | null)[],
  onChange: () => void = () => {},
  deps: PreloadDeps = browserDeps,
) {
  const blobs = new Map<number, string>();
  const status: PreloadStatus[] = urls.map(() => "idle");
  const abort = new AbortController();
  let disposed = false;
  let running: Promise<void> | null = null;

  function keep(index: number, blob: Blob) {
    if (disposed) return;
    blobs.set(index, deps.createUrl(blob));
    status[index] = "ready";
    onChange();
  }

  /** Nạp lại file đã có trong cache và bỏ file của đề khác. */
  async function restore() {
    try {
      const cache = await deps.openCache();
      if (!cache) return;
      const wanted = new Set(urls.flatMap((u) => (u ? [cacheKey(u)] : [])));
      for (const request of await cache.keys())
        if (!wanted.has(cacheKey(request.url))) await cache.delete(request);
      for (const [index, url] of urls.entries()) {
        if (!url || disposed) continue;
        const hit = await cache.match(cacheKey(url));
        if (hit) keep(index, await hit.blob());
      }
    } catch {
      // Cache hỏng hoặc bị chặn: vẫn tải qua mạng như thường.
    }
  }
  const restored = restore();

  async function download(index: number) {
    const url = urls[index];
    if (!url || status[index] === "ready") return;
    status[index] = "loading";
    onChange();
    for (let attempt = 0; !disposed; attempt++) {
      try {
        const response = await deps.fetch(url, {
          signal: abort.signal,
          priority: "low",
        } as RequestInit);
        if (!response.ok) throw new Error("HTTP " + response.status);
        const copy = response.clone();
        const blob = await response.blob();
        keep(index, blob);
        try {
          await (await deps.openCache())?.put(cacheKey(url), copy);
        } catch {
          // Hết dung lượng: giữ blob trong bộ nhớ là đủ cho lượt này.
        }
        return;
      } catch {
        if (disposed) return;
        if (attempt >= RETRY_DELAYS.length) {
          status[index] = "error";
          onChange();
          return;
        }
        await deps.sleep(RETRY_DELAYS[attempt]);
      }
    }
  }

  return {
    /** Xong khi đã đọc cache; nên đợi trước khi chọn nguồn phát đầu tiên. */
    restored,
    /** URL nên phát: blob đã tải nếu có, không thì URL gốc. */
    source(index: number): string | null {
      return blobs.get(index) ?? urls[index] ?? null;
    },
    status(index: number): PreloadStatus {
      return status[index] ?? "idle";
    },
    /** Tải các section còn lại: sau section đang nghe trước, rồi vòng về đầu. Gọi lại không tải trùng. */
    preloadOthers(current: number): Promise<void> {
      if (running) return running;
      running = (async () => {
        await restored;
        for (let step = 1; step < urls.length && !disposed; step++)
          await download((current + step) % urls.length);
        running = null;
      })();
      return running;
    },
    dispose() {
      disposed = true;
      abort.abort();
      for (const url of blobs.values()) deps.revokeUrl(url);
      blobs.clear();
    },
  };
}

export type AudioPreloader = ReturnType<typeof createAudioPreloader>;
