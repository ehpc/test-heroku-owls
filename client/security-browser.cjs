'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-background-networking'] });
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.hostname === '127.0.0.1' && url.port === '3001' ? route.continue() : route.abort();
    });
    const dialogs = [];
    page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
    await page.goto('http://127.0.0.1:3001/');
    await page.getByText('HOME', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Test', exact: true }).click();
    await page.getByText('TEST', { exact: true }).waitFor();
    for (let i = 0; i < 50 && dialogs.length === 0; i++) await page.waitForTimeout(100);
    assert.ok(dialogs.includes('Wasssssuuup'), 'actual server API response must reach the client');
    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await page.getByText('HOME', { exact: true }).waitFor();
    await page.close();
    const offline = await browser.newPage();
    await offline.goto('http://127.0.0.1:3001/robots.txt');
    await offline.evaluate(async () => {
      await navigator.serviceWorker.register('/service-worker.js');
      await navigator.serviceWorker.ready;
    });
    await offline.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await offline.context().setOffline(true);
    await offline.goto('http://127.0.0.1:3001/test');
    await offline.getByText('TEST', { exact: true }).waitFor();
    console.log('Built client, real server API, browser routes and optional offline navigation passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
