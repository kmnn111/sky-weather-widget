'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const geo = require('../../geo.js');
const cn = require('../../cn-source.js');

const okJson = body => ({ ok: true, status: 200, json: async () => body });

async function withFetch(mock, fn) {
  const orig = globalThis.fetch;
  globalThis.fetch = mock;
  try { return await fn(); }
  finally { globalThis.fetch = orig; }
}

test('H6 got：HTTP 503 带短退避重试一次后成功', async () => {
  let calls = 0;
  const t0 = Date.now();
  await withFetch(async () => {
    calls++;
    return calls === 1 ? { ok: false, status: 503 } : okJson({ ok: 1 });
  }, async () => {
    const out = await geo.got('https://example.test/503', 2000, {}, 2);
    assert.deepEqual(out, { ok: 1 });
    assert.equal(calls, 2);
    assert.ok(Date.now() - t0 >= 500, '重试前应有 500–800ms 短退避');
  });
});

test('H6 got：HTTP 429 重试一次；404 等确定性 4xx 不重试', async () => {
  let calls = 0;
  await withFetch(async () => {
    calls++;
    return calls === 1 ? { ok: false, status: 429 } : okJson({ ok: 2 });
  }, async () => {
    const out = await geo.got('https://example.test/429', 2000, {}, 2);
    assert.deepEqual(out, { ok: 2 });
    assert.equal(calls, 2);
  });

  calls = 0;
  await withFetch(async () => {
    calls++;
    return { ok: false, status: 404 };
  }, async () => {
    await assert.rejects(geo.got('https://example.test/404', 2000, {}, 2), /HTTP 404/);
    assert.equal(calls, 1, '404 不应重试');
  });
});

test('H6 got：超时 AbortError 也退避重试一次', async () => {
  let calls = 0;
  await withFetch((u, init) => {
    calls++;
    if (calls === 1) {
      return new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () =>
          reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })));
      });
    }
    return Promise.resolve(okJson({ ok: 3 }));
  }, async () => {
    const out = await geo.got('https://example.test/slow', 20, {}, 2);
    assert.deepEqual(out, { ok: 3 });
    assert.equal(calls, 2);
  });
});

test('H6 got：网络层 fetch failed（有 cause）保持重试；tries=1 时单发不重试', async () => {
  let calls = 0;
  await withFetch(async () => {
    calls++;
    if (calls === 1) {
      const err = new TypeError('fetch failed');
      err.cause = Object.assign(new Error('socket reset'), { code: 'ECONNRESET' });
      throw err;
    }
    return okJson({ ok: 4 });
  }, async () => {
    assert.deepEqual(await geo.got('https://example.test/reset', 2000, {}, 2), { ok: 4 });
    assert.equal(calls, 2);
  });

  calls = 0;
  await withFetch(async () => { calls++; return { ok: false, status: 500 }; }, async () => {
    await assert.rejects(geo.got('https://example.test/once', 2000, {}, 1), /HTTP 500/);
    assert.equal(calls, 1);
  });
});

test('H6 cn-source.fetchIndex：d1 瞬时 503 自动重试一次并解析 dataSK/dataZS', async () => {
  let calls = 0;
  await withFetch(async () => {
    calls++;
    if (calls === 1) return { ok: false, status: 503 };
    return {
      ok: true, status: 200,
      text: async () => 'var dataSK={"cityname":"慈溪","temp":"20","weathercode":"d00","weather":"晴"};' +
        'var alarmDZ={"w":[]};var dataZS={"zs":{"ag_hint":"较易发","ag_des_s":"天气较易引发过敏"}};'
    };
  }, async () => {
    const idx = await cn.fetchIndex('101210403');
    assert.equal(calls, 2);
    assert.equal(idx.sk.cityname, '慈溪');
    assert.equal(idx.zs.zs.ag_hint, '较易发');
  });
});
