export function makeRecencyFilter<T>(timeFn: (item: T) => number): (items: T[]) => T[] {
  let lastTime = 0;

  return function (items: T[]): T[] {
    const out: T[] = [];

    for (const item of items) {
      if (timeFn(item) > lastTime) {
        out.push(item);
      }
    }

    for (const item of out) {
      lastTime = Math.max(lastTime, timeFn(item));
    }

    return out;
  };
}

/**
 * Passes only the new items to `send`, like makeRecencyFilter(). Items count as
 * seen once `send` succeeds, so a failed upload is included in the next one.
 */
export function makeRecencyUploader<T>(
  timeFn: (item: T) => number,
  send: (items: T[]) => Promise<void>,
): (items: T[]) => Promise<void> {
  let lastTime = 0;

  return async function (items: T[]): Promise<void> {
    const newItems = items.filter(item => timeFn(item) > lastTime);
    if (newItems.length === 0) {
      return;
    }

    await send(newItems);
    lastTime = Math.max(...newItems.map(timeFn));
  };
}
