'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openExternalSafely, isAllowedExtUrl } = require('../../ext-guard.js');

test('openExternalSafely：openExternal 失败必须返回 false（不再假成功）', async () => {
  let called = 0;
  const shellReject = { openExternal: async () => { called++; throw new Error('no handler'); } };
  assert.equal(await openExternalSafely(shellReject, 'https://www.windy.com/?temp,30,121,8'), false);
  assert.equal(called, 1);
  const shellThrow = { openExternal: () => { throw new Error('sync throw'); } };
  assert.equal(await openExternalSafely(shellThrow, 'https://www.windy.com/?temp,30,121,8'), false);
});

test('openExternalSafely：成功返回 true 且打开规范化 URL；非白名单不调用系统 shell', async () => {
  let seen = '';
  const shell = { openExternal: async u => { seen = u; } };
  assert.equal(await openExternalSafely(shell, 'https://www.windy.com/?uvindex,22.30,114.17,8,d:picker'), true);
  assert.equal(seen, 'https://www.windy.com/?uvindex,22.30,114.17,8,d:picker');
  seen = '';
  assert.equal(await openExternalSafely(shell, 'https://evil.test/'), false);
  assert.equal(await openExternalSafely(shell, 'http://www.windy.com/'), false);
  assert.equal(seen, '', '被拒不触达 shell');
  assert.equal(isAllowedExtUrl('https://windy.com.evil.test/'), false);
});
