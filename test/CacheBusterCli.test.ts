import * as assert from 'node:assert';
import { describe, it } from 'node:test';
import { CacheBusterCli } from '../src/CacheBusterCli.js';
import { TestUtil } from './TestUtil.js';

describe('CacheBusterCli', () => {
  const inputDir = 'test/fixtures/all/in';
  const outputDir = 'test/fixtures/all/out';

  const cli = new CacheBusterCli();

  it('runs without config', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(await cli.run([inputDir, outputDir]), 1);
  });

  it('prints usage if --help is passed', async (t) => {
    const mockLog = t.mock.method(console, 'log');
    mockLog.mock.mockImplementation(() => {});

    assert.deepStrictEqual(await cli.run(['--help']), 0);
    assert.deepStrictEqual(mockLog.mock.calls[0].arguments, [cli.help()]);
  });

  it('fails if no arguments are given', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(await cli.run([]), 1);
    assert.deepStrictEqual(mockError.mock.calls[0].arguments, [
      'No input directory given',
    ]);
  });

  it('fails if no output dir is given', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(await cli.run([inputDir]), 1);
    assert.deepStrictEqual(mockError.mock.calls[0].arguments, [
      'No output directory given',
    ]);
  });

  it('fails with invalid config', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(
      await cli.run([
        inputDir,
        outputDir,
        'test/fixtures/all/config.invalid.json',
      ]),
      1,
    );
    assert.deepStrictEqual(mockError.mock.calls[0].arguments, [
      '"dynamic" must be an array of strings',
    ]);
  });

  it('runs with valid config but fails because of unresolved references', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(
      await cli.run([
        inputDir,
        outputDir,
        'test/fixtures/all/config.valid.json',
      ]),
      1,
    );
  });

  it('runs successfully with the right config', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    assert.deepStrictEqual(
      await cli.run([
        inputDir,
        outputDir,
        'test/fixtures/all/config.pass.json',
      ]),
      0,
    );
    assert.deepStrictEqual(mockError.mock.callCount(), 0);
  });

  it('handles absolute paths correctly', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    await TestUtil.cleanDir(outputDir);

    assert.deepStrictEqual(
      await cli.run([inputDir, outputDir, 'test/fixtures/all/config.abs.json']),
      0,
    );
    assert.deepStrictEqual(mockError.mock.callCount(), 0);

    const out = await TestUtil.readDirRecursive(outputDir);

    assert.deepStrictEqual(out, [
      '.v-10a34637ad66.gitignore',
      'assets',
      'assets/my.ignored.v-10a34637ad66.svg', // Correct because of absolute /*.ignored.svg path
      'assets/test.v-330398492fd7.svg',
      'base',
      'base/base.html',
      'index.html',
      'scripts',
      'scripts/circular',
      'scripts/circular/a.v-16366238dd29.js',
      'scripts/circular/b.v-106d8a6f33a5.js',
      'scripts/lib.v-f5ccc2bed2a9.js',
      'scripts/main.v-f39e95e65666.js',
      'scripts/obscure.v-fa2f21162a2b.js',
      'scripts/sourceMap.js.v-87f04cb7a7aa.map',
      'scripts/sourceMap.v-94d20f64b292.js',
      'styles',
      'styles/h1.v-ed1e118152fe.css',
      'styles/main.v-206eafe2ce73.css',
      'sw.js',
    ]);
  });
});
