'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const vm = require('node:vm');
const { rollup } = require('rollup');
const { terser } = require('rollup-plugin-terser');
const jsonpath = require('jsonpath');
const proxyAgent = require('http-proxy-agent');
const sockjs = require('sockjs');
const WebSocket = require('ws');

async function listen(server) {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return server.address().port;
}

(async () => {
  assert.deepEqual(jsonpath.query({ items: [{ active: true, value: 42 }, { active: false, value: 7 }] }, '$.items[?(@.active)].value'), [42]);
  const bundle = await rollup({ input: 'fixture', plugins: [{ name: 'fixture', resolveId: id => id === 'fixture' ? id : null, load: id => id === 'fixture' ? 'export const answer = 6 * 7;' : null }, terser({ numWorkers: 1 })] });
  const output = await bundle.generate({ format: 'cjs' });
  const exports = {};
  vm.runInNewContext(output.output[0].code, { exports });
  assert.equal(exports.answer, 42);
  await bundle.close();

  const proxy = http.createServer((req, res) => {
    assert.equal(req.url, 'http://example.invalid/fixture');
    res.end('proxied');
  });
  const proxyPort = await listen(proxy);
  try {
    const body = await new Promise((resolve, reject) => {
      http.get('http://example.invalid/fixture', { agent: proxyAgent(`http://127.0.0.1:${proxyPort}`) }, res => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { text += chunk; });
        res.on('end', () => resolve(text));
      }).on('error', reject);
    });
    assert.equal(body, 'proxied');
  } finally { await new Promise(resolve => proxy.close(resolve)); }

  const server = http.createServer();
  const transport = sockjs.createServer({ log: () => {} });
  transport.on('connection', connection => connection.on('data', message => connection.write(message)));
  transport.installHandlers(server, { prefix: '/sockjs' });
  const port = await listen(server);
  try {
    await new Promise((resolve, reject) => {
      const socket = new WebSocket(`ws://127.0.0.1:${port}/sockjs/123/fixture/websocket`, { origin: `http://127.0.0.1:${port}` });
      const timer = setTimeout(() => { socket.terminate(); reject(new Error('SockJS fixture timed out')); }, 5000);
      socket.on('error', error => { clearTimeout(timer); reject(error); });
      socket.on('message', frame => {
        const value = frame.toString();
        if (value === 'o') { socket.send(JSON.stringify(['fixture'])); return; }
        try {
          assert.equal(value, 'a["fixture"]');
          clearTimeout(timer);
          socket.close();
          resolve();
        } catch (error) { clearTimeout(timer); socket.terminate(); reject(error); }
      });
    });
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  console.log('Actual JSONPath, Rollup minifier, HTTP proxy and SockJS consumers passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
