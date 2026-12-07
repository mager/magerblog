import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer, request } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

let child, port, token;
function call(path, { host = `127.0.0.1:${port}`, origin, method = 'GET', csrf } = {}) {
  return new Promise((resolve, reject) => {
    const headers = { Host: host, 'Content-Type': 'application/json' };
    if (origin) headers.Origin = origin;
    if (csrf) headers['X-Routing-Lab-Token'] = csrf;
    const req = request({ hostname: '127.0.0.1', port, path, method, headers }, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.end(method === 'POST' ? '{}' : undefined);
  });
}

before(async () => {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  child = spawn(process.execPath, [fileURLToPath(new URL('../experiments/emissary-routing-lab/server.mjs', import.meta.url))], {
    env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Lab server startup timed out')), 5000);
    child.stdout.once('data', () => { clearTimeout(timeout); resolve(); });
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Lab exited: ${code}`)); });
  });
  token = JSON.parse((await call('/api/status')).body).csrfToken;
});
after(() => child?.kill());

test('forwarded localhost hosts load the lab and submit through preserved or rewritten Host', async () => {
  const preview = 'localhost:53787';
  const page = await call('/', { host: preview });
  assert.equal(page.status, 200);
  assert.match(page.body, /Routing Lab/);
  for (const host of [preview, `127.0.0.1:${port}`]) {
    const response = await call('/api/connect', { host, origin: `http://${preview}`, method: 'POST', csrf: token });
    assert.equal(response.status, 400);
    assert.match(response.body, /Enter an Emissary API key/);
  }
});

test('forwarding support still rejects nonlocal hosts, foreign origins and missing tokens', async () => {
  for (const host of ['evil.example', 'localhost.evil.example:53787', '127.0.0.1.evil.example', 'localhost:99999']) {
    assert.equal((await call('/', { host })).status, 403);
  }
  for (const options of [
    { origin: 'https://evil.example', csrf: token },
    { origin: 'http://localhost:53787' },
    { origin: 'http://localhost:53787', csrf: 'wrong' },
    { csrf: token },
  ]) assert.equal((await call('/api/connect', { method: 'POST', ...options })).status, 403);
});

test('the page attaches its startup token when submitting the local connection form', async () => {
  const page = await call('/');
  const dom = new JSDOM(page.body, { url: 'http://localhost:53787', runScripts: 'dangerously', beforeParse(window) {
    window.fetch = async (path, options = {}) => {
      const response = await call(path, {
        host: 'localhost:53787', origin: 'http://localhost:53787',
        method: options.method, csrf: options.headers?.['X-Routing-Lab-Token'],
      });
      return { ok: response.status < 400, json: async () => JSON.parse(response.body) };
    };
  } });
  try {
    const doc = dom.window.document;
    const wait = async condition => {
      for (let i = 0; i < 100; i++) {
        if (condition()) return;
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      throw new Error('Page did not reach expected state');
    };
    await wait(() => doc.getElementById('destination').textContent === 'Fast');
    doc.getElementById('connect-form').dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
    await wait(() => doc.getElementById('status').textContent === 'Enter an Emissary API key.');
    assert.equal(doc.getElementById('connect').disabled, false);
  } finally { dom.window.close(); }
});
