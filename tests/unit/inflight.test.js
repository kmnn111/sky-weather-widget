'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createKeyedInflight } = require('../../lib/inflight.js');

test('weatherInflight A→B→A：同 key 复用同一 Promise，B 互不干扰', async () => {
  const m = createKeyedInflight();
  const calls = [];
  const resolvers = {};
  const exec = key => new Promise(resolve => {
    calls.push(key);
    resolvers[key] = resolve;
  });
  const pA1 = m.run('A', () => exec('A'));
  const pB = m.run('B', () => exec('B'));
  const pA2 = m.run('A', () => exec('A'));
  assert.equal(pA1, pA2, '第二次 A 必须命中首个 A');
  assert.notEqual(pA1, pB);
  assert.deepEqual(calls, ['A', 'B']);
  assert.equal(m.size(), 2);
  assert.equal(m.has('A'), true);
  // B 先完成只清理 B，不能误删 A
  resolvers.B('b');
  assert.equal(await pB, 'b');
  assert.equal(m.has('A'), true);
  assert.equal(m.has('B'), false);
  resolvers.A('a');
  assert.equal(await pA1, 'a');
  assert.equal(m.size(), 0, '全部 settle 后 Map 不残留');
  // settle 后再次调用 A 是新的请求
  const pA3 = m.run('A', async () => 'a2');
  assert.notEqual(pA3, pA1);
  assert.equal(await pA3, 'a2');
});

test('weatherInflight 失败也会清理，不把 key 永久卡死', async () => {
  const m = createKeyedInflight();
  const p1 = m.run('X', async () => { throw new Error('boom'); });
  const p2 = m.run('X', async () => 'never');
  assert.equal(p1, p2, '失败前同 key 仍共享 promise');
  await assert.rejects(p1, /boom/);
  await new Promise(r => setImmediate(r));
  assert.equal(m.size(), 0);
  assert.equal(await m.run('X', async () => 'ok'), 'ok');
});
