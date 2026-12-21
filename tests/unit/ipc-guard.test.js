'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('../../lib/ipc-guard.js');

test('isTrustedSender：只放行主窗主 frame 的 renderer/index.html', () => {
  const mainFrame = { url: 'file:///C:/Users/Test/app/renderer/index.html' };
  const wc = { mainFrame };
  const win = { isDestroyed: () => false, webContents: wc };
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: mainFrame }, win), true);
  assert.equal(g.isTrustedSender({ sender: {}, senderFrame: mainFrame }, win), false, '别的 webContents 拒绝');
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: { url: mainFrame.url } }, win), false, '子 frame/伪造 frame 拒绝');
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: { url: 'https://evil.test/renderer/index.html' } }, win), false);
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: { url: 'file:///C:/app/renderer/other.html' } }, win), false);
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: null }, win), false);
  assert.equal(g.isTrustedSender({ sender: wc, senderFrame: mainFrame }, { isDestroyed: () => true, webContents: wc }), false);
  assert.equal(g.isTrustedSender(null, win), false);
});

test('createRateLimiter：窗口内封顶，窗口推进后恢复，key 相互独立', () => {
  let now = 1000;
  const rl = g.createRateLimiter(() => now);
  assert.equal(rl.allow('geo:search', 2, 1000), true);
  assert.equal(rl.allow('geo:search', 2, 1000), true);
  assert.equal(rl.allow('geo:search', 2, 1000), false);
  assert.equal(rl.allow('notify', 1, 1000), true, '别的 key 不受影响');
  assert.equal(rl.allow('notify', 1, 1000), false);
  now = 1999;
  assert.equal(rl.allow('geo:search', 2, 1000), false);
  now = 2000;
  assert.equal(rl.allow('geo:search', 2, 1000), true, '新窗口重置');
});

test('validateWeatherQuery：范围/类型/编码清洗', () => {
  const ok = g.validateWeatherQuery({ lat: 30.17, lon: 121.26, name: ' 慈溪 ', code: '101210403', extra: 'x' });
  assert.deepEqual(ok, { lat: 30.17, lon: 121.26, name: '慈溪', code: '101210403' });
  assert.equal(g.validateWeatherQuery({ lat: 0, lon: 0, name: '', code: '' }).lat, 0, '0 坐标合法');
  assert.ok(g.validateWeatherQuery({ lat: 90, lon: 180 }), '边界 ±90/±180 合法');
  assert.ok(g.validateWeatherQuery({ lat: -90, lon: -180 }));
  assert.equal(g.validateWeatherQuery({ lat: 90.0001, lon: 0 }), null);
  assert.equal(g.validateWeatherQuery({ lat: 0, lon: -180.0001 }), null);
  assert.equal(g.validateWeatherQuery({ lat: '30', lon: '121' }), null, '字符串坐标拒绝');
  assert.equal(g.validateWeatherQuery({ lat: NaN, lon: 0 }), null);
  assert.equal(g.validateWeatherQuery({ lat: 0, lon: Infinity }), null);
  assert.equal(g.validateWeatherQuery(null), null);
  const badCode = g.validateWeatherQuery({ lat: 1, lon: 2, code: '../evil' });
  assert.equal(badCode.code, '', '非数字城市码丢弃');
  const longName = g.validateWeatherQuery({ lat: 1, lon: 2, name: 'x'.repeat(200) });
  assert.equal(longName.name.length, 60);
});

test('validateReverseQuery：不再因缺 p 直接抛错，坐标严格校验', () => {
  assert.equal(g.validateReverseQuery(null), null);
  assert.equal(g.validateReverseQuery({ lat: '1&x=2', lon: 0 }), null);
  assert.deepEqual(g.validateReverseQuery({ lat: -33.8, lon: 151.2, fallbackName: '悉尼' }), { lat: -33.8, lon: 151.2, fallbackName: '悉尼' });
});

test('validateUpdateUrl：HTTPS-only，localhost http 放行，拒绝 userinfo/反斜杠/控制字符', () => {
  assert.equal(g.validateUpdateUrl('https://updates.example.com/app/'), 'https://updates.example.com/app');
  assert.equal(g.validateUpdateUrl('http://127.0.0.1:17321/'), 'http://127.0.0.1:17321');
  assert.equal(g.validateUpdateUrl('http://localhost:8080'), 'http://localhost:8080');
  assert.equal(g.validateUpdateUrl('http://192.168.1.2/'), null);
  assert.equal(g.validateUpdateUrl('https://user:pw@updates.example.com/'), null);
  assert.equal(g.validateUpdateUrl('https://updates.example.com\\@evil.test/'), null);
  assert.equal(g.validateUpdateUrl('javascript:alert(1)'), null);
  assert.equal(g.validateUpdateUrl('https://updates.example.com/\nfoo'), null);
  assert.equal(g.validateUpdateUrl(''), '');
});

test('isPngDataUrl：只收 PNG base64 且有长度上限', () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';
  assert.equal(g.isPngDataUrl(png, 1000), true);
  assert.equal(g.isPngDataUrl(png, 10), false);
  assert.equal(g.isPngDataUrl('data:image/svg+xml;base64,PHN2Zz4=', 1000), false);
  assert.equal(g.isPngDataUrl('data:image/png;base64,***', 1000), false);
  assert.equal(g.isPngDataUrl(null, 1000), false);
});
