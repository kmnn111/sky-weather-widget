'use strict';
/**
 * IPC 信任边界与入参校验（主进程共用，tests/unit 可直接 require）
 * - isTrustedSender：只接受本应用主窗口主 frame 的 file://renderer/index.html
 * - createRateLimiter：固定窗口限流（防止被注入的渲染层高频触发网络/写盘/通知）
 * - 坐标/字符串/图片/更新源校验：所有 IPC 入口必须先过这里再触达业务
 */

const MAX_TEXT = 120;

function isTrustedSender(event, win) {
  if (!event || !win || win.isDestroyed()) return false;
  const wc = win.webContents;
  if (!wc || event.sender !== wc) return false;
  const frame = event.senderFrame;
  if (!frame || frame !== wc.mainFrame) return false;
  let u;
  try { u = new URL(String(frame.url || '')); } catch (e) { return false; }
  if (u.protocol !== 'file:') return false;
  let p;
  try { p = decodeURIComponent(u.pathname); } catch (e) { p = u.pathname; }
  return /\/renderer\/index\.html$/i.test(p.replace(/\\/g, '/'));
}

function createRateLimiter(nowFn) {
  const now = typeof nowFn === 'function' ? nowFn : Date.now;
  const buckets = new Map();
  return {
    allow(key, max, windowMs) {
      const t = now();
      let b = buckets.get(key);
      if (!b || t - b.start >= windowMs) { b = { start: t, count: 0 }; buckets.set(key, b); }
      if (b.count >= max) return false;
      b.count++;
      if (buckets.size > 512) {
        for (const [k, v] of buckets) if (t - v.start >= 60000) buckets.delete(k);
      }
      return true;
    },
    reset() { buckets.clear(); }
  };
}

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const validCoord = (lat, lon) => isNum(lat) && isNum(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
const cleanText = (v, max = MAX_TEXT) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
const validCityCode = code => { const c = cleanText(code, 16); return /^\d{5,12}$/.test(c) ? c : ''; };

/** weather:get / weather:archive / city:current 共用：坐标必须是有限数值且在合法范围 */
function validateWeatherQuery(p) {
  if (!p || typeof p !== 'object') return null;
  const lat = p.lat, lon = p.lon;
  if (!validCoord(lat, lon)) return null;
  return { lat, lon, name: cleanText(p.name, 60), code: validCityCode(p.code) };
}

function validateReverseQuery(p) {
  if (!p || typeof p !== 'object') return null;
  if (!validCoord(p.lat, p.lon)) return null;
  return { lat: p.lat, lon: p.lon, fallbackName: cleanText(p.fallbackName, 60) };
}

/** 更新源：只收 https；本地调试允许 localhost/127.0.0.1/[::1] 的 http；拒绝 userinfo/反斜杠/控制字符 */
function validateUpdateUrl(raw, opts) {
  const allowLocalHttp = !opts || opts.allowLocalHttp !== false;
  const s = String(raw == null ? '' : raw).trim().slice(0, 500);
  if (!s) return '';
  if (/[\\\u0000-\u001f\u007f]/.test(s)) return null;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  if (u.username || u.password) return null;
  const local = /^(127\.0\.0\.1|localhost|\[::1\])$/i.test(u.hostname);
  if (u.protocol !== 'https:' && !(allowLocalHttp && local && u.protocol === 'http:')) return null;
  return u.href.replace(/\/+$/, '');
}

function isPngDataUrl(s, maxLen = 12 * 1024 * 1024) {
  if (typeof s !== 'string' || s.length > maxLen) return false;
  return /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
}

module.exports = {
  isTrustedSender, createRateLimiter, isNum, validCoord, cleanText, validCityCode,
  validateWeatherQuery, validateReverseQuery, validateUpdateUrl, isPngDataUrl
};
