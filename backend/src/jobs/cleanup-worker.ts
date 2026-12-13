export function startCleanupWorker(run: () => Promise<{ failed: number }>, intervalMs: number, name: string) {
  let current: Promise<void> | undefined;
  let stopped = false;
  let timer: NodeJS.Timeout | undefined;
  function tick() {
    if (stopped || current) return;
    let delay = intervalMs;
    current = Promise.resolve().then(run).then(result => {
      if (result.failed) {
        delay = Math.min(intervalMs, 300_000);
        console.error(`${name} will retry work that could not finish.`);
      }
    }).catch(() => {
      delay = Math.min(intervalMs, 300_000);
      console.error(`${name} could not finish. The worker will retry.`);
    }).finally(() => {
      current = undefined;
      if (!stopped) timer = setTimeout(tick, delay).unref();
    });
  }
  tick();
  return async () => {
    stopped = true;
    clearTimeout(timer);
    await current;
  };
}
