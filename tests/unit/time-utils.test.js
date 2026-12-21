'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('../../lib/time-utils.js');

test('archiveRanges：本地跨午夜（00:05）不因 toISOString UTC 偏移一天', () => {
  const r = t.archiveRanges(new Date(2026, 11, 21, 0, 5, 0));
  assert.deepEqual(r.hist, { start: '2016-12-21', end: '2025-12-21' });
  assert.deepEqual(r.recent, { start: '2026-11-16', end: '2026-12-15' });
});

test('archiveRanges：闰日 2/29 在同日 10 年窗口回退 2/28，不生成非法日期', () => {
  const r = t.archiveRanges(new Date(2028, 1, 29, 0, 1, 0));
  assert.deepEqual(r.hist, { start: '2018-02-28', end: '2027-02-28' });
  assert.equal(r.recent.end, '2028-02-23');
  assert.equal(r.recent.start, '2028-01-25');
});

test('archiveRanges：跨月/跨年按本地日历加减（近 35 天 / 近 6 天）', () => {
  const r = t.archiveRanges(new Date(2026, 2, 1, 23, 59, 0));
  assert.equal(r.recent.start, '2026-01-25');
  assert.equal(r.recent.end, '2026-02-23');
  const r2 = t.archiveRanges(new Date(2027, 0, 3, 1, 0, 0));
  assert.equal(r2.recent.start, '2026-11-29');
  assert.equal(r2.recent.end, '2026-12-28');
});

test('addLocalDays / localYmd：setDate 日历加减（DST 切换日也不丢一天）', () => {
  const d = new Date(2026, 2, 9, 0, 30, 0);
  const prev = t.addLocalDays(d, -1);
  assert.equal(prev.getFullYear(), 2026);
  assert.equal(prev.getMonth(), 2);
  assert.equal(prev.getDate(), 8);
  assert.equal(t.localYmd(new Date(2026, 0, 5)), '2026-01-05');
});
