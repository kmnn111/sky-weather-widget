'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Weather = require('../../renderer/weather.js');

test('真实 0 与缺值：isNum/numOrNull 不把 null/空串/boolean 当 0', () => {
  assert.equal(Weather.isNum(0), true);
  assert.equal(Weather.numOrNull(0), 0);
  assert.equal(Weather.numOrNull('0'), 0);
  assert.equal(Weather.numOrNull(null), null);
  assert.equal(Weather.numOrNull(undefined), null);
  assert.equal(Weather.numOrNull(''), null);
  assert.equal(Weather.numOrNull(NaN), null);
  assert.equal(Weather.numOrNull(false), null);
  assert.equal(Weather.numOrNull(Infinity), null);
});

test('codeInfo：0=晴，null/undefined/NaN/空串=未知而非阴/多云', () => {
  assert.equal(Weather.codeInfo(0, 1).text, '晴');
  assert.equal(Weather.codeInfo(0, 0).icon, 'moon');
  for (const bad of [null, undefined, NaN, '']) {
    const r = Weather.codeInfo(bad, 1);
    assert.equal(r.group, 'unknown');
    assert.equal(r.text, '--');
  }
  assert.equal(Weather.codeInfo(999, 1).text, '多云', '未知数字码保留历史兜底');
});

test('windLevel 既有契约保留；windDir 缺值不再伪造北风', () => {
  assert.equal(Weather.windLevel(0.5), 0);
  assert.equal(Weather.windLevel(5), 1);
  assert.equal(Weather.windLevel(39), 6);
  assert.equal(Weather.windLevel(120), 12);
  assert.equal(Weather.windLevel(undefined), 0);
  assert.equal(Weather.windDir(0), '北风');
  assert.equal(Weather.windDir(90), '东风');
  assert.equal(Weather.windDir(-90), '西风');
  assert.equal(Weather.windDir(null), '风向未知');
});

test('calcAQI：全缺返回 null；真实 0 污染物仍算出 AQI 0 优；数字字符串可计算', () => {
  assert.equal(Weather.calcAQI(null), null);
  assert.equal(Weather.calcAQI({ current: { pm2_5: null, pm10: undefined, ozone: NaN, carbon_monoxide: '' } }), null);
  const zero = Weather.calcAQI({ current: { pm2_5: 0, pm10: 0, ozone: 0, nitrogen_dioxide: 0, sulphur_dioxide: 0, carbon_monoxide: 0 } });
  assert.equal(zero.aqi, 0);
  assert.equal(zero.level, '优');
  assert.equal(zero.sub.pm25.value, 0);
  const s = Weather.calcAQI({ current: { pm2_5: '35' } });
  assert.equal(s.sub.pm25.value, '35');
  assert.equal(s.aqi, 50);
});

test('生活指数：缺值返回 --，不把缺值当 0 或直接下结论', () => {
  assert.equal(Weather.clothing(null, false).lv, '--');
  assert.equal(Weather.clothing(0, false).lv, '寒冷');
  assert.equal(Weather.uv(null).lv, '--');
  assert.equal(Weather.uv(0).lv, '弱');
  assert.equal(Weather.carWash(null, 'clear').lv, '--');
  assert.equal(Weather.carWash(0, 'clear').lv, '适宜');
  assert.equal(Weather.sport('clear', null, 10).lv, '--');
  assert.equal(Weather.cold(null, null).lv, '--');
  // 能见度 0m 是真实零值：必须触发低能见度提示
  assert.ok(Weather.travel('clear', 0, 0, 20).some(t => /能见度低/.test(t)));
  assert.ok(!Weather.travel('clear', 0, 5000, 20).some(t => /能见度/.test(t)));
});

test('buildAlerts / summarizeDaily：null/undefined/NaN 不产生 NaN 文案也不误报', () => {
  const d = {
    time: ['2026-12-21', '2026-12-22'],
    weather_code: [null, 0],
    temperature_2m_max: [null, 36], temperature_2m_min: [undefined, 10],
    precipitation_probability_max: [null, NaN],
    wind_speed_10m_max: [null, 50], uv_index_max: [8]
  };
  const out = Weather.buildAlerts(d, {});
  assert.ok(Array.isArray(out));
  assert.equal(out.some(a => /NaN|undefined|null/.test(a.text)), false, JSON.stringify(out));
  assert.ok(out.some(a => /风力较大/.test(a.text)));
  assert.match(out.find(a => /高温/.test(a.text) || /紫外线/.test(a.text)).text, /高温|紫外线/);
  assert.deepEqual(Weather.buildAlerts(null, null), []);
  const sd = Weather.summarizeDaily({ daily: { time: ['2026-12-21'], weather_code: [0] }, hourly: {} }, 0);
  assert.equal(sd.text, '晴');
  const sdNull = Weather.summarizeDaily({ daily: { time: ['2026-12-21'], weather_code: [null] }, hourly: null }, 0);
  assert.equal(sdNull.group, 'unknown');
});
