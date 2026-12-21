'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { dockTarget, computeDockRestore, PILL_W } = require('../../lib/dock-geom.js');

const primary = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 }, scaleFactor: 1.25 };
const left = { id: 2, workArea: { x: -2560, y: 0, width: 2560, height: 1400 }, scaleFactor: 1 };
const right = { id: 3, workArea: { x: 1920, y: 0, width: 2560, height: 1440 }, scaleFactor: 1.5 };
const displays = [primary, left, right];

test('dockTarget：负坐标副屏上的小窗落在该副屏，不被夹回主屏', () => {
  // 窗口在左屏中部（小窗中心位于 -1600 左右）
  const b = { x: -2160, y: 180, width: 480, height: 920 };
  const t = dockTarget({ bounds: b, displays, primary, baseW: 480 });
  assert.equal(t.displayId, 2);
  assert.ok(t.pillX < 0, 'pillX 仍为负坐标');
  assert.equal(t.x, t.pillX - Math.round((480 - PILL_W) / 2));
  assert.equal(t.y, 0);
  assert.ok(t.relX > 0 && t.relX < 1);
});

test('dockTarget：右屏贴右边缘夹紧在右屏 workArea 内', () => {
  const b = { x: 4300, y: 100, width: 480, height: 920 };
  const t = dockTarget({ bounds: b, displays, primary, baseW: 480 });
  assert.equal(t.displayId, 3);
  assert.equal(t.pillX, 1920 + 2560 - PILL_W);
  assert.equal(t.relX, 1);
});

test('computeDockRestore：旧数据只有负 dockX 也能找对副屏', () => {
  const r = computeDockRestore({ dockX: -2000, dockDisplayId: undefined, dockRelX: undefined, displays, primary, baseW: 480 });
  assert.equal(r.displayId, 2);
  assert.equal(r.pillX, -2000);
  assert.equal(r.x, -2000 - 116);
  assert.equal(r.y, 0);
});

test('computeDockRestore：同显示器 DPI/分辨率变化按相对位置还原', () => {
  // 原 2560 宽屏 relX=0.5 → 缩放到 1920 宽（模拟 DPI 变更后 workArea 变窄）
  const shrunk = [{ id: 2, workArea: { x: -1920, y: 0, width: 1920, height: 1080 }, scaleFactor: 1.5 }, primary];
  const r = computeDockRestore({ dockX: -1280, dockDisplayId: 2, dockRelX: 0.5, displays: shrunk, primary, baseW: 480 });
  assert.equal(r.displayId, 2);
  assert.equal(r.pillX, -1920 + Math.round(0.5 * (1920 - PILL_W)));
  assert.equal(r.relX, 0.5);
});

test('computeDockRestore：显示器被拔除时落到最近屏并夹紧，不飞出屏幕', () => {
  const two = [primary, left]; // 右屏 3 已拔除
  const r = computeDockRestore({ dockX: 3000, dockDisplayId: 3, dockRelX: 0.4, displays: two, primary, baseW: 480 });
  assert.equal(r.displayId, 1);
  assert.equal(r.pillX, 1920 - PILL_W);
  assert.ok(r.x >= 0 - 116 && r.x < 1920);
});

test('computeDockRestore：无记忆位置时默认主屏右上角留白，tiny workArea 不产生负宽', () => {
  const r = computeDockRestore({ dockX: null, dockDisplayId: null, dockRelX: null, displays: [primary], primary, baseW: 480 });
  assert.equal(r.pillX, 1920 - PILL_W - 36);
  const tiny = [{ id: 9, workArea: { x: 0, y: 0, width: 200, height: 200 }, scaleFactor: 1 }];
  const r2 = computeDockRestore({ dockX: 500, dockDisplayId: 9, dockRelX: 1, displays: tiny, primary: tiny[0], baseW: 480 });
  assert.equal(r2.pillX, 0);
  assert.equal(r2.relX, 0);
});
