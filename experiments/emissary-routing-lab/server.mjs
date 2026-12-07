import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { classes, cases } from './config.mjs';

const port = Number(process.env.PORT || 4317);
const origin = `http://127.0.0.1:${port}`;
const csrfToken = randomBytes(32).toString('hex');
// A local SSH/preview tunnel can use a different hostname and port.
const localAuthority = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::([0-9]{1,5}))?$/;
function isLocalAuthority(value) {
  const match = typeof value === 'string' && value.match(localAuthority);
  return !!match && (!match[1] || (Number(match[1]) > 0 && Number(match[1]) <= 65535));
}
function isLocalOrigin(value) {
  return typeof value === 'string' && value.startsWith('http://') && isLocalAuthority(value.slice(7));
}
let connection = null;
let connecting = false;
const upstream = 'https://api.withemissary.com/v1';
class LabError extends Error {}

async function emissary(path, body, key) {
  const start = performance.now();
  const response = await fetch(`${upstream}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30000), redirect: 'error',
  });
  if (!response.ok) throw new LabError(`Emissary returned HTTP ${response.status}. Check credentials, credit, and account access.`);
  const data = await response.json();
  return { data, apiRoundTripMs: Math.round(performance.now() - start) };
}

async function bodyOf(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (Buffer.byteLength(text) > 32000) throw new LabError('Request too large.');
  }
  return JSON.parse(text || '{}');
}

createServer(async (req, res) => {
  const json = (status, value) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)); };
  // Keep loopback hosts only. A per-process token protects writes even when a
  // tunnel rewrites Host but preserves the browser's original local Origin.
  if (!isLocalAuthority(req.headers.host)) return json(403, { error: `Open a local tunnel to ${origin}` });
  if (req.method === 'POST' && (!isLocalOrigin(req.headers.origin) || req.headers['x-routing-lab-token'] !== csrfToken)) return json(403, { error: 'Reload the local lab before submitting this request.' });
  try {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" });
      return res.end(await readFile(new URL('./index.html', import.meta.url)));
    }
    if (req.method === 'GET' && req.url === '/api/status') return json(200, { connected: !!connection, model: connection?.model, csrfToken, classes, cases });
    if (req.method !== 'POST') return json(404, { error: 'Not found.' });
    const body = await bodyOf(req);
    if (req.url === '/api/connect') {
      if (connecting) return json(409, { error: 'Connection already in progress.' });
      if (connection) return json(409, { error: 'Disconnect before creating another experiment.' });
      const key = typeof body.key === 'string' ? body.key.trim() : '';
      if (!key || key.length > 2000) return json(400, { error: 'Enter an Emissary API key.' });
      connecting = true;
      try {
        const { data } = await emissary('experiments', { name: 'mager-routing-lab', mode: 'routing', classes }, key);
        if (typeof data.id !== 'string' || typeof data.latest_version !== 'string') throw new LabError('Unexpected experiment response. Check your dashboard before retrying creation.');
        connection = { key, model: `${data.id}/${data.latest_version}` };
        return json(200, { model: connection.model });
      } finally { connecting = false; }
    }
    if (req.url === '/api/disconnect') { connection = null; return json(200, { disconnected: true }); }
    if (req.url === '/api/route') {
      const current = connection;
      if (!current) return json(401, { error: 'Connect Emissary first.' });
      if (typeof body.input !== 'string' || !body.input.trim() || body.input.length > 8000) return json(400, { error: 'Enter a request between 1 and 8,000 characters.' });
      const result = await emissary('classification', { model: current.model, input: body.input, data_format: 'probs' }, current.key);
      const probs = result.data.data?.[0]?.probs;
      const names = classes.map(c => c.name);
      if (!probs || Object.keys(probs).length !== names.length || names.some(n => typeof probs[n] !== 'number' || !Number.isFinite(probs[n]) || probs[n] < 0 || probs[n] > 1) || Math.abs(names.reduce((sum, n) => sum + probs[n], 0) - 1) > .02) throw new LabError('Unexpected probability response from Emissary. No route selected.');
      return json(200, { source: 'emissary-live', model: current.model, probs, apiRoundTripMs: result.apiRoundTripMs, responseId: result.data.id, timestamp: new Date().toISOString() });
    }
    return json(404, { error: 'Not found.' });
  } catch (error) {
    // Never reflect arbitrary transport errors: they can contain credential values.
    const message = error.name === 'TimeoutError' ? 'Emissary timed out after 30 seconds. Retry when ready.' : error instanceof SyntaxError ? 'Invalid JSON response or request.' : error instanceof LabError ? error.message : 'Request failed. Check your connection and try again.';
    json(502, { error: message });
  }
}).listen(port, '127.0.0.1', () => console.log(`Routing Lab prototype: ${origin}`));
