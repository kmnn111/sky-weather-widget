'use strict';
/**
 * 按 key 管理并发中的 Promise：
 * 同一 key 并发调用共享同一个 Promise；A→B→A 场景中第二次 A 命中第一次 A；
 * 任一 key settle 后只清理自己（不误删后到的同 key 新请求）。
 */
function createKeyedInflight() {
  const map = new Map();
  return {
    run(key, fn) {
      const hit = map.get(key);
      if (hit) return hit;
      let p;
      try { p = Promise.resolve(fn()); } catch (e) { return Promise.reject(e); }
      map.set(key, p);
      const done = () => { if (map.get(key) === p) map.delete(key); };
      p.then(done, done);
      return p;
    },
    has(key) { return map.has(key); },
    size() { return map.size; },
    clear() { map.clear(); }
  };
}

module.exports = { createKeyedInflight };
