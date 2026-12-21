'use strict';
/**
 * 多显示器吸顶几何（纯函数，Electron screen 结果作输入，便于单测）
 * 坐标均为 Electron DIP。覆盖负坐标、不同 DPI（workArea 宽度变化）、显示器拔除。
 */

const PILL_W = 248;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function displayContainingPill(displays, pillX, fallback) {
  const list = Array.isArray(displays) ? displays : [];
  const cx = pillX + PILL_W / 2;
  let best = null, bestDist = Infinity;
  for (const d of list) {
    if (!d || !d.workArea) continue;
    const wa = d.workArea;
    if (cx >= wa.x && cx <= wa.x + wa.width) return d;
    const dist = cx < wa.x ? wa.x - cx : cx - (wa.x + wa.width);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  return best || fallback || list[0] || null;
}

/** 以窗口 bounds 推出应吸附到的显示器、小窗 pill 左边界 x、相对水平位置 (0..1) 与大窗 x */
function dockTarget({ bounds, displays, primary, baseW = 480, pillW = PILL_W }) {
  const rawPillX = Math.round(bounds.x + baseW / 2 - pillW / 2);
  const list = Array.isArray(displays) ? displays : [];
  const display = displayContainingPill(list, rawPillX, primary) || primary;
  if (!display || !display.workArea) {
    return { displayId: null, pillX: rawPillX, x: Math.round(bounds.x), y: Math.round(bounds.y), relX: 0 };
  }
  const wa = display.workArea;
  const maxPillX = wa.x + Math.max(0, wa.width - pillW);
  const pillX = clamp(rawPillX, wa.x, maxPillX);
  const relX = wa.width > pillW ? clamp((pillX - wa.x) / (wa.width - pillW), 0, 1) : 0;
  return {
    displayId: display.id,
    pillX,
    x: pillX - Math.round((baseW - pillW) / 2),
    y: wa.y,
    relX
  };
}

/**
 * 启动恢复：
 * 1) dockDisplayId 仍在 + dockRelX 有效 → 按当前显示器宽度比例还原（DPI/分辨率变化不走位）
 * 2) 否则按 dockX（绝对 DIP，可负）找所在/最近显示器；显示器已拔除则落到最近/主屏并夹紧
 */
function computeDockRestore({ dockX, dockDisplayId, dockRelX, displays, primary, baseW = 480, pillW = PILL_W }) {
  const list = Array.isArray(displays) ? displays : [];
  const prim = primary || list[0] || null;
  const idMatch = dockDisplayId != null ? list.find(d => d && String(d.id) === String(dockDisplayId)) : null;
  let target = idMatch;
  let pillX;
  if (target && typeof dockRelX === 'number' && Number.isFinite(dockRelX)) {
    const wa = target.workArea;
    const span = Math.max(0, wa.width - pillW);
    pillX = wa.x + Math.round(clamp(dockRelX, 0, 1) * span);
  } else {
    const savedX = (typeof dockX === 'number' && Number.isFinite(dockX))
      ? dockX
      : (prim ? prim.workArea.x + prim.workArea.width - pillW - 36 : 0);
    if (!target) target = displayContainingPill(list, savedX, prim);
    if (!target) target = prim;
    if (!target || !target.workArea) return { displayId: null, pillX: savedX, x: Math.round(savedX), y: 0, relX: 0 };
    const wa = target.workArea;
    pillX = clamp(Math.round(savedX), wa.x, wa.x + Math.max(0, wa.width - pillW));
  }
  const wa = target.workArea;
  pillX = clamp(Math.round(pillX), wa.x, wa.x + Math.max(0, wa.width - pillW));
  const relX = wa.width > pillW ? clamp((pillX - wa.x) / (wa.width - pillW), 0, 1) : 0;
  return {
    displayId: target.id,
    pillX,
    x: pillX - Math.round((baseW - pillW) / 2),
    y: wa.y,
    relX
  };
}

module.exports = { PILL_W, clamp, displayContainingPill, dockTarget, computeDockRestore };
