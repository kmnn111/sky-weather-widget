'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const EXTRA_SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'renderer', 'extra.js'), 'utf8');

function makeEl() {
  const children = new Map();
  const classes = new Set();
  return {
    innerHTML: '',
    textContent: '',
    style: {},
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      contains: c => classes.has(c),
      toggle: (c, force) => {
        const on = force === undefined ? !classes.has(c) : !!force;
        if (on) classes.add(c); else classes.delete(c);
        return on;
      }
    },
    querySelector(sel) {
      if (!children.has(sel)) children.set(sel, makeEl());
      return children.get(sel);
    },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
    hasAttribute() { return false; },
    setAttribute() {},
    insertAdjacentHTML() {},
    appendChild() {},
    getAttribute() { return null; }
  };
}

function loadExtra(opts = {}) {
  const elements = new Map();
  const calls = { archive: 0, notify: [] };
  const fixedNow = opts.now || new Date(2026, 11, 22, 10, 20, 0);
  const Units = {
    cityNow: () => new Date(fixedNow.getTime()),
    temp: v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v))) ? '--' : Math.round(Number(v)) + '°',
    num: v => Number(v),
    delta: v => (v === null || v === undefined || !Number.isFinite(Number(v))) ? '--' : Math.round(Number(v)) + '°',
    windText: v => (v === null || v === undefined || !Number.isFinite(Number(v))) ? '--' : Number(v).toFixed(1) + ' km/h',
    windFromMs: v => (v === null || v === undefined || !Number.isFinite(Number(v))) ? '--' : (Number(v) * 3.6).toFixed(1) + ' km/h',
    windParts: v => ({ num: v === null || v === undefined ? '--' : (Number(v) / 3.6).toFixed(1), unit: 'm/s' })
  };
  const windowObj = {
    SkyUnits: Units,
    __extraWeather: null,
    __extraSettings: {},
    Lunar: null,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {}
  };
  const documentObj = {
    hidden: false,
    getElementById: id => elements.get(id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
    body: { classList: makeEl().classList }
  };
  const sky = {
    fetchArchive: async (lat, lon) => {
      calls.archive++;
      if (opts.fetchArchive) return opts.fetchArchive(lat, lon);
      return {
        hist: { daily: { time: [], temperature_2m_mean: [] } },
        recent: { daily: { time: [], precipitation_sum: [] } }
      };
    },
    notify: (title, body) => { calls.notify.push({ title, body }); },
    radarFrames: async () => null,
    cityCurrent: async () => null,
    updateSettings: async patch => patch,
    savePng: async () => null,
    copyPng: async () => false,
    openExternal: async () => true
  };
  const sandbox = {
    window: windowObj,
    document: documentObj,
    sky,
    console: { log() {}, warn() {}, error() {} },
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(EXTRA_SRC, ctx, { filename: 'renderer/extra.js' });
  return { window: windowObj, Extra: windowObj.Extra, elements, calls };
}

function pad2(n) { return String(n).padStart(2, '0'); }
function buildMinutely(date = new Date(2026, 11, 22, 0, 0, 0), count = 96) {
  const time = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(date.getTime() + i * 15 * 60 * 1000);
    time.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`);
  }
  return time;
}

function weatherWithHourly(time = ['2026-12-22T10:00']) {
  return { utc_offset_seconds: 28800, current: {}, hourly: { time } };
}

test('H1 花粉卡：Open-Meteo 全 null + cnZs.ag_* 定性兜底（不伪装粒/m³进度条）', () => {
  const h = loadExtra();
  const pol = makeEl();
  h.elements.set('modPollen', pol);
  const t = ['2026-12-22T10:00'];
  const w = weatherWithHourly(t);
  const air = {
    hourly: {
      time: t,
      alder_pollen: [null], birch_pollen: [null], grass_pollen: [null], ragweed_pollen: [null]
    }
  };
  h.Extra._test.renderReal(w, air, { ag_hint: '较易发', ag_des_s: '天气条件较易引发过敏，注意防护' });
  const body = pol.querySelector('.x-body').innerHTML;
  const badge = pol.querySelector('.x-badge-slot').innerHTML;
  assert.match(body, /较易发/);
  assert.match(body, /天气条件较易引发过敏，注意防护/);
  assert.match(body, /来源：中国天气网 · 过敏指数/);
  assert.doesNotMatch(body, /x-track|粒\/m³/);
  assert.match(badge, /较易发/);
  assert.match(badge, /warn/);
  assert.equal(pol.classList.contains('lv3'), true);
});

test('H1 花粉卡：过敏等级 → tone / setLv 1~5 映射，仅有 ag_des_s 也能兜底', () => {
  const cases = [
    ['极不易发', '', 1, null],
    ['不易发', '', 2, null],
    ['较易发', 'warn', 3, 'warn'],
    ['易发', 'bad', 4, 'bad'],
    ['极易发', 'bad', 5, 'bad']
  ];
  for (const [hint, tone, lv, badgeTone] of cases) {
    const h = loadExtra();
    const pol = makeEl();
    h.elements.set('modPollen', pol);
    const w = weatherWithHourly();
    h.Extra._test.renderReal(w, { hourly: { time: ['2026-12-22T10:00'] } }, { ag_hint: hint, ag_des_s: '建议' });
    const badge = pol.querySelector('.x-badge-slot').innerHTML;
    assert.match(badge, new RegExp(hint));
    if (badgeTone) assert.match(badge, new RegExp(badgeTone), hint + ' 角标颜色');
    else assert.doesNotMatch(badge, /x-badge (?:warn|bad)/, hint + ' 应为默认色');
    assert.equal(pol.classList.contains('lv' + lv), true, hint + ' setLv=' + lv);
    for (let k = 1; k <= 5; k++) {
      if (k !== lv) assert.equal(pol.classList.contains('lv' + k), false, hint + ' 不应残留 lv' + k);
    }
  }
  // 只有 ag_des_s（无 ag_hint）：主值回落「过敏指数」，角标也用「过敏指数」
  const h = loadExtra();
  const pol = makeEl();
  h.elements.set('modPollen', pol);
  h.Extra._test.renderReal(weatherWithHourly(), null, { ag_des_s: '今日过敏风险较低' });
  assert.match(pol.querySelector('.x-body').innerHTML, /过敏指数/);
  assert.match(pol.querySelector('.x-body').innerHTML, /今日过敏风险较低/);
  assert.match(pol.querySelector('.x-badge-slot').innerHTML, /过敏指数/);
});

test('H1 花粉卡：alder_pollen 单字段/任意有效子集即可渲染', () => {
  const h = loadExtra();
  const pol = makeEl();
  h.elements.set('modPollen', pol);
  const t = ['2026-12-22T10:00'];
  const w = weatherWithHourly(t);
  // 只有 alder_pollen 一个数组，其余三个完全缺失
  h.Extra._test.renderReal(w, { hourly: { time: t, alder_pollen: [260] } }, { ag_hint: '极易发', ag_des_s: '防备' });
  const body = pol.querySelector('.x-body').innerHTML;
  const badge = pol.querySelector('.x-badge-slot').innerHTML;
  assert.match(body, /桤木花粉/);
  assert.match(body, /很高/);
  assert.match(body, /x-track/);
  assert.doesNotMatch(body, /中国天气网/, '有有效数值时不应走国内定性兜底');
  assert.match(badge, /桤木 很高/);
  assert.match(badge, /bad/);
  assert.equal(pol.classList.contains('lv5'), true);

  // alder 为 null、仅 grass 有效：跳过缺测项，只渲染有效子集
  const h2 = loadExtra();
  const pol2 = makeEl();
  h2.elements.set('modPollen', pol2);
  h2.Extra._test.renderReal(w, {
    hourly: { time: t, alder_pollen: [null], birch_pollen: [], grass_pollen: [30], ragweed_pollen: [null] }
  }, null);
  const body2 = pol2.querySelector('.x-body').innerHTML;
  assert.match(body2, /草花粉/);
  assert.doesNotMatch(body2, /桤木花粉|桦树花粉|豚草花粉/);
  assert.match(pol2.querySelector('.x-badge-slot').innerHTML, /草花 中等/);
});

test('H1 花粉卡：区分「暂无覆盖」（air.hourly 存在）与「数据缺失」', () => {
  const h = loadExtra();
  const pol = makeEl();
  h.elements.set('modPollen', pol);
  const t = ['2026-12-22T10:00'];
  const w = weatherWithHourly(t);
  // 接口返回了 air.hourly 但该区域无任何花粉数值
  h.Extra._test.renderReal(w, { hourly: { time: t, alder_pollen: [null], birch_pollen: [null] } }, null);
  assert.match(pol.querySelector('.x-body').innerHTML, /该地区暂无花粉监测/);
  assert.match(pol.querySelector('.x-badge-slot').innerHTML, /暂无覆盖/);
  assert.equal(pol.classList.contains('lv1') || pol.classList.contains('lv2') || pol.classList.contains('lv3') ||
    pol.classList.contains('lv4') || pol.classList.contains('lv5'), false);

  // air 缺失（或没有 hourly）→ 数据缺失
  h.Extra._test.renderReal(w, null, null);
  assert.match(pol.querySelector('.x-body').innerHTML, /花粉数据暂不可用/);
  assert.match(pol.querySelector('.x-badge-slot').innerHTML, /数据缺失/);

  h.Extra._test.renderReal(w, { current: { pm2_5: 20, pm10: 40 } }, {});
  assert.match(pol.querySelector('.x-body').innerHTML, /花粉数据暂不可用/);
  assert.match(pol.querySelector('.x-badge-slot').innerHTML, /数据缺失/);
});

test('H5 rainTipText：按城市当前槽位扫描，null 不当作 0', () => {
  const h = loadExtra(); // cityNow = 2026-12-22 10:20 → 当前槽 10:15（index 41）
  const time = buildMinutely();
  const precip = time.map(() => 0);
  precip[43] = 0.6; // 10:45，即从当前槽起 +2 槽 → 约 30 分钟后
  const w = { utc_offset_seconds: 28800, minutely_15: { time, precipitation: precip, weather_code: time.map(() => 61) } };
  h.window.__extraWeather = w;
  assert.equal(h.Extra._test.rainTipText(), '约 30 分钟后有雨，出门记得带伞~');

  // 当前槽起第 2 个槽有雨（上午 00:00 槽全干），旧实现固定从索引 0 扫会误报「不会下雨」
  const dryNight = time.map(() => 0.2);
  for (let i = 41; i < 48; i++) dryNight[i] = 0;
  dryNight[42] = 0.3; // 10:30
  h.window.__extraWeather = { ...w, minutely_15: { ...w.minutely_15, precipitation: dryNight } };
  assert.equal(h.Extra._test.rainTipText(), '约 15 分钟后有雨，出门记得带伞~');

  // 全 null：不能冒充「未来两小时不会下雨」
  h.window.__extraWeather = { ...w, minutely_15: { ...w.minutely_15, precipitation: time.map(() => null) } };
  assert.equal(h.Extra._test.rainTipText(), '');

  // 当前正在下雨，下一槽已停
  const raining = time.map(() => 0);
  raining[41] = 0.4;
  h.window.__extraWeather = { ...w, minutely_15: { ...w.minutely_15, precipitation: raining } };
  assert.match(h.Extra._test.rainTipText(), /雨约 15 分钟后停/);
});

test('H5 evalAlerts：降雨提醒从当前城市槽位起扫未来 lead 分钟', () => {
  const h = loadExtra(); // 10:20 → 当前槽 10:15（index 41）
  const time = buildMinutely();
  const precip = time.map(() => 0);
  precip[42] = 0.4; // 10:30，即当前槽起第 2 槽 → 30 分钟内
  const w = { utc_offset_seconds: 28800, minutely_15: { time, precipitation: precip } };
  h.window.__extraSettings = { alerts: [{ id: 'rain1', type: 'rain', threshold: 0.1, lead: 60, enabled: true, label: '降雨提醒' }] };
  h.Extra._test.evalAlerts(w);
  assert.equal(h.calls.notify.length, 1);
  assert.match(h.calls.notify[0].body, /30 分钟内有雨，记得带伞/);
  assert.match(h.calls.notify[0].body, /降雨提醒/);
});

test('H5 evalAlerts：温度/UV/风速/降水缺测为 null 时全部跳过，真实 0 仍能触发', () => {
  const h = loadExtra();
  const time = buildMinutely();
  const w = {
    utc_offset_seconds: 28800,
    current: { temperature_2m: null, wind_speed_10m: null },
    daily: { uv_index_max: [null] },
    minutely_15: { time, precipitation: time.map(() => null) }
  };
  h.window.__extraSettings = {
    alerts: [
      { id: 'm_below', type: 'tempBelow', threshold: 10, enabled: true },
      { id: 'm_above', type: 'tempAbove', threshold: 0, enabled: true },
      { id: 'm_uv', type: 'uv', threshold: 0, enabled: true },
      { id: 'm_wind', type: 'wind', threshold: 0, enabled: true },
      { id: 'm_rain', type: 'rain', threshold: 0.1, lead: 60, enabled: true }
    ]
  };
  h.Extra._test.evalAlerts(w);
  assert.equal(h.calls.notify.length, 0, '缺测不得按 0 误报');

  // 真实 0°C 仍触发 tempBelow
  h.window.__extraSettings = { alerts: [{ id: 'zero', type: 'tempBelow', threshold: 1, enabled: true }] };
  h.Extra._test.evalAlerts({ ...w, current: { temperature_2m: 0, wind_speed_10m: 0 } });
  assert.equal(h.calls.notify.length, 1);
  assert.match(h.calls.notify[0].body, /当前 0°，注意加衣/);
});

test('H8 ensureArchive：归档失败记录短失败态并渲染暂不可用（不再永久加载中）', async () => {
  const h = loadExtra({ fetchArchive: async () => null });
  const hist = makeEl(), precip = makeEl();
  h.elements.set('modHistory', hist);
  h.elements.set('modPrecipstat', precip);
  h.window.__extraWeather = {
    utc_offset_seconds: 28800,
    daily: { temperature_2m_max: [12], temperature_2m_min: [2] }
  };
  const loc = { lat: 30.17, lon: 121.26 };
  assert.equal(await h.Extra.ensureArchive(loc), null);
  assert.equal(h.calls.archive, 1);
  // 2 分钟短失败态内不重复请求
  assert.equal(await h.Extra.ensureArchive(loc), null);
  assert.equal(h.calls.archive, 1);
  h.Extra._test.renderHistory();
  h.Extra._test.renderPrecipStat();
  assert.match(hist.querySelector('.x-body').innerHTML, /历史数据暂不可用/);
  assert.match(precip.querySelector('.x-body').innerHTML, /降水统计暂不可用/);
  assert.doesNotMatch(hist.querySelector('.x-body').innerHTML, /加载中/);
  assert.doesNotMatch(precip.querySelector('.x-body').innerHTML, /加载中/);
});

test('H8 ensureArchive：请求抛错同样落入失败态', async () => {
  const h = loadExtra({ fetchArchive: async () => { throw new Error('network down'); } });
  const hist = makeEl(), precip = makeEl();
  h.elements.set('modHistory', hist);
  h.elements.set('modPrecipstat', precip);
  h.window.__extraWeather = { daily: { temperature_2m_max: [12], temperature_2m_min: [2] } };
  assert.equal(await h.Extra.ensureArchive({ lat: 1.5, lon: 2.5 }), null);
  h.Extra._test.renderHistory();
  h.Extra._test.renderPrecipStat();
  assert.match(hist.querySelector('.x-body').innerHTML, /历史数据暂不可用/);
  assert.match(precip.querySelector('.x-body').innerHTML, /降水统计暂不可用/);
});

test('H8 renderAll：仅月相开启不触发归档请求；开启历史/降水统计才触发', async () => {
  const weather = {
    utc_offset_seconds: 28800, current: {},
    hourly: { time: [], uv_index: [], visibility: [] },
    daily: { time: [], uv_index_max: [], temperature_2m_max: [], temperature_2m_min: [], sunrise: [], sunset: [] }
  };
  const loc = { lat: 30.17, lon: 121.26 };
  const h1 = loadExtra();
  h1.Extra.renderAll({ weather }, { modules: { moon: true, history: false, precipstat: false, radar: false, cities: false } }, loc);
  await new Promise(r => setImmediate(r));
  assert.equal(h1.calls.archive, 0, '月相本地推算不应请求 Archive');

  const h2 = loadExtra();
  h2.Extra.renderAll({ weather }, { modules: { moon: false, history: true, precipstat: false, radar: false, cities: false } }, loc);
  await new Promise(r => setImmediate(r));
  assert.equal(h2.calls.archive, 1, '历史对比开启应触发归档');
});
