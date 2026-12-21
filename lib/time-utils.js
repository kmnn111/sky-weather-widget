'use strict';
/**
 * 本地日历日期工具：归档查询日期必须按本地日历做加减（不能用 864e5 固定毫秒 / toISOString 的 UTC 日期）。
 */
const pad2 = n => String(n).padStart(2, '0');
const isLeapYear = y => (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);

function ymdOf(y, m, d) {
  if (m === 2 && d === 29 && !isLeapYear(y)) d = 28;
  return `${y}-${pad2(m)}-${pad2(d)}`;
}
function localYmd(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function addLocalDays(date, delta) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}
/** 历史同期 10 年窗口 + 近 35 天（到 6 天前）降水窗口；2/29 在非闰年回退到 2/28 */
function archiveRanges(now) {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  return {
    hist: { start: ymdOf(y - 10, m, d), end: ymdOf(y - 1, m, d) },
    recent: { start: localYmd(addLocalDays(now, -35)), end: localYmd(addLocalDays(now, -6)) }
  };
}
module.exports = { pad2, isLeapYear, localYmd, addLocalDays, archiveRanges };
