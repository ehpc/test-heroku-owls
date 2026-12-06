'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-background-networking']});
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.hostname === '127.0.0.1' && url.port === '3000' ? route.continue() : route.abort();
    });
    const dialogs = [];
    page.on('dialog', async dialog => {dialogs.push(dialog.message()); await dialog.dismiss();});
    const connected = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Vite HMR websocket did not connect')), 10000);
      page.on('websocket', socket => {
        const url = new URL(socket.url());
        if (url.hostname !== '127.0.0.1' || url.port !== '3000') {clearTimeout(timeout); reject(new Error('Unexpected websocket origin')); return;}
        socket.on('framereceived', event => {
          try {
            if (JSON.parse(event.payload.toString()).type === 'connected') {clearTimeout(timeout); resolve();}
          } catch (_) { /* Other dev-server frames are not the connection handshake. */ }
        });
      });
    });
    await page.goto('http://127.0.0.1:3000/');
    await page.getByText('HOME', {exact: true}).waitFor();
    await connected;
    await page.getByRole('link', {name: 'Test', exact: true}).click();
    await page.getByText('TEST', {exact: true}).waitFor();
    for (let i = 0; i < 50 && dialogs.length === 0; i++) await page.waitForTimeout(100);
    assert(dialogs.includes('Wasssssuuup'), 'development proxy must return the real local API response');
    console.log('Actual Vite development server rendered both routes, proxied the API and completed the HMR websocket handshake.');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
