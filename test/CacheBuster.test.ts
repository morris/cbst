import * as assert from 'node:assert';
import { beforeEach, describe, it } from 'node:test';
import { CacheBuster } from '../src/CacheBuster.js';
import { TestUtil } from './TestUtil.js';

describe('CacheBuster', () => {
  const errors: Error[] = [];
  const options = {
    inputDir: 'test/fixtures/all/in',
    outputDir: 'test/fixtures/all/out',
    exclude: ['example.com'],
  };

  beforeEach(async () => {
    errors.length = 0;

    await TestUtil.cleanDir(options.outputDir);
  });

  it('gets the base of HTML files', async () => {
    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    assert.deepStrictEqual(await cb.getBase('index.html'), '.');
    assert.deepStrictEqual(await cb.getBase('base/base.html'), '/');

    assert.deepStrictEqual(errors, []);
  });

  it('gets references in HTML files', async () => {
    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    assert.deepStrictEqual(await cb.getReferences('index.html'), [
      'styles/main.css',
      'assets/test.svg',
      'scripts/main.js',
    ]);

    assert.deepStrictEqual(await cb.getReferences('base/base.html'), [
      'styles/main.css',
      'assets/test.svg',
      'scripts/main.js',
    ]);

    assert.deepStrictEqual(errors, []);
  });

  it('gets references in JS files', async () => {
    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    assert.deepStrictEqual(await cb.getReferences('scripts/main.js'), [
      'scripts/lib.js',
      'sw.js',
    ]);

    assert.deepStrictEqual(await cb.getReferences('scripts/lib.js'), []);

    assert.deepStrictEqual(await cb.getReferences('scripts/circular/a.js'), [
      'scripts/circular/b.js',
    ]);

    assert.deepStrictEqual(errors, []);
  });

  it('transforms HTML files', async () => {
    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    const result = await cb.transformFile('index.html');

    assert.deepStrictEqual(
      result.toString(),
      `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Hello World</title>
    <link rel="stylesheet" href="./styles/main.v-206eafe2ce.css" />
    <script
      defer
      data-domain="example.com"
      src="https://thirdparty.io/js/script.js"
    ></script>
  </head>
  <body>
    <h1>Test</h1>
    <p><img src="./assets/test.v-330398492f.svg" /></p>
    <p><a href="mailto:foo@bar.cbst">Contact</a></p>
    <script type="module">
      import { main } from './scripts/main.v-f39e95e656.js';

      main();
    </script>
  </body>
</html>
`,
    );

    assert.deepStrictEqual(errors, []);
  });

  it('works', async (t) => {
    const mockError = t.mock.method(console, 'error');
    mockError.mock.mockImplementation(() => {});

    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    await cb.run();

    assert.deepStrictEqual(
      errors.map((err) => err.message).sort((a, b) => (a < b ? -1 : 1)),
      [
        'Could not resolve ..jpg from /obscure.html',
        'Could not resolve 404.js from /obscure.html',
        'Could not resolve test..jpg from /obscure.html',
        'Could not resolve wut.jpg from /obscure.html',
      ],
    );

    const out = await TestUtil.readDirRecursive(options.outputDir);

    assert.deepStrictEqual(out, [
      '.v-10a34637ad.gitignore',
      'assets',
      'assets/my.ignored.v-10a34637ad.svg',
      'assets/test.v-330398492f.svg',
      'base',
      'base/base.html',
      'ignored',
      'ignored/test.html',
      'index.html',
      'obscure.html',
      'scripts',
      'scripts/circular',
      'scripts/circular/a.v-16366238dd.js',
      'scripts/circular/b.v-106d8a6f33.js',
      'scripts/lib.v-f5ccc2bed2.js',
      'scripts/main.v-f39e95e656.js',
      'scripts/obscure.v-fa2f21162a.js',
      'scripts/sourceMap.js.v-87f04cb7a7.map',
      'scripts/sourceMap.v-94d20f64b2.js',
      'styles',
      'styles/h1.v-ed1e118152.css',
      'styles/main.v-206eafe2ce.css',
      'sw.v-93724d33b5.js',
    ]);
  });

  it('works with the example', async () => {
    const options = {
      inputDir: 'test/fixtures/example/in',
      outputDir: 'test/fixtures/example/out',
    };

    await TestUtil.cleanDir(options.outputDir);

    const cb = new CacheBuster(options);

    cb.on('error', (err) => errors.push(err));

    await cb.run();

    assert.deepStrictEqual(errors, []);

    const out = await TestUtil.readDirRecursive(options.outputDir);

    assert.deepStrictEqual(out, [
      'assets',
      'assets/loading.v-10a34637ad.svg',
      'assets/welcome.v-10a34637ad.svg',
      'index.html',
      'scripts',
      'scripts/hello.v-538560b08e.js',
      'scripts/main.v-40ab2c3e37.js',
      'styles',
      'styles/main.v-391c31c655.css',
    ]);
  });

  describe('correctly identifies external references', () => {
    const cb = new CacheBuster({
      inputDir: 'test/fixtures/example/in',
      outputDir: 'test/fixtures/example/out',
    });

    const testCases: [string, boolean][] = [
      ['http://test', true],
      ['http://example.com', true],
      ['file://test.exe', true],
      ['//test.exe', true],
      ['http+x://test.exe', true],
      ['mailto:me@example.com', true],
      ['ftp-my-breh:upload', true],
      ['ftp+my.breh:upload', true],
      ['scripts/test.js', false],
      ['./styles/main.css', false],
    ];

    for (const [reference, result] of testCases) {
      it(`(${reference} ${result})`, () => {
        assert.deepStrictEqual(cb.isExternalReference(reference), result);
      });
    }
  });
});
