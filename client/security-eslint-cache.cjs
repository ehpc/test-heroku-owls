'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const {ESLint} = require('eslint');

(async () => {
  const dir = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP, 'owls-eslint-'));
  const source = path.join(dir, 'fixture.js');
  const eslint = new ESLint({useEslintrc: false, cache: true, cacheLocation: path.join(dir, 'cache'), cacheStrategy: 'content', overrideConfig: {env: {es6: true}, rules: {'no-undef': 'error'}}});
  try {
    fs.writeFileSync(source, 'const value = 1;\n');
    const first = await eslint.lintFiles(source);
    assert.equal(first[0].errorCount, 0);
    fs.writeFileSync(source, 'missingGlobal();\n');
    const second = await eslint.lintFiles(source);
    assert.equal(second[0].errorCount, 1);
    assert.equal(second[0].messages[0].ruleId, 'no-undef');
    console.log('Real ESLint cache invalidated the changed file and reported the undefined global.');
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
})().catch(error => {console.error(error); process.exitCode = 1;});
