import { describe, it, expect } from 'vitest';
import { makeRecencyFilter, makeRecencyUploader } from '../src/filter.js';

describe('makeRecencyFilter()', () => {
  it('should return a stateful filter which discards items older than the most recent one seen', () => {
    interface FakeEntry {
      type: string;
      someDateKey: number;
    }

    function sgv(date: number): FakeEntry {
      return { type: 'sgv', someDateKey: date };
    }

    const filter = makeRecencyFilter<FakeEntry>(item => item.someDateKey);

    expect(filter([2, 3, 4].map(sgv))).toHaveLength(3);

    expect(filter([2, 3, 4].map(sgv))).toHaveLength(0);

    const filtered = filter([2, 3, 4, 8, 6, 7, 5].map(sgv));
    expect(filtered).toHaveLength(4);
    const dates = filtered.map(f => f.someDateKey);
    for (const val of [5, 6, 7, 8]) {
      expect(dates).toContain(val);
    }
  });
});

describe('makeRecencyUploader()', () => {
  it('should send only new items, and send them again after a failed upload', async () => {
    const batches: number[][] = [];
    let nightscoutIsUp = true;
    const upload = makeRecencyUploader<number>(
      item => item,
      async items => {
        if (!nightscoutIsUp) throw new Error('HTTP 503');
        batches.push(items);
      },
    );

    await upload([1, 2]);

    nightscoutIsUp = false;
    await expect(upload([1, 2, 3])).rejects.toThrow('HTTP 503');

    nightscoutIsUp = true;
    await upload([1, 2, 3, 4]);
    await upload([1, 2, 3, 4]);

    expect(batches).toEqual([[1, 2], [3, 4]]);
  });
});
