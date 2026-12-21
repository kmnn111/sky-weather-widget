'use strict';
/** 按地点 key 保存最近一次成功天气（全源失败时只允许同地点 stale 续用，A 城失败不得套用 B 城数据） */
function createLastGood(limit = 16) {
  const m = new Map();
  return {
    get(key) { return m.get(key) || null; },
    set(key, val) {
      if (m.has(key)) m.delete(key);
      m.set(key, val);
      while (m.size > limit) m.delete(m.keys().next().value);
      return val;
    },
    size() { return m.size; }
  };
}
module.exports = { createLastGood };
