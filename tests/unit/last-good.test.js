'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLastGood } = require('../../lib/last-good.js');

test('lastGoodWeather：按地点分桶，A 城失败不会拿 B 城旧数据顶包', () => {
  const g = createLastGood(3);
  g.set('30.1700,121.2600', { city: 'A' });
  g.set('40.0000,116.0000', { city: 'B' });
  assert.deepEqual(g.get('30.1700,121.2600'), { city: 'A' });
  assert.equal(g.get('22.3000,114.1000'), null, '没有缓存的地点返回 null（明确报错，不串城）');
  assert.deepEqual(g.get('40.0000,116.0000'), { city: 'B' });
});

test('lastGoodWeather：容量上限淘汰最旧，重复 set 刷新热度', () => {
  const g = createLastGood(2);
  g.set('A', 1); g.set('B', 2); g.get('A'); g.set('A', 3);
  g.set('C', 4);
  assert.equal(g.size(), 2);
  assert.equal(g.get('A'), 3);
  assert.equal(g.get('B'), null);
  assert.equal(g.get('C'), 4);
});
