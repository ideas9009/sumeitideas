import { createServer } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom' });
try {
  const { render } = await server.ssrLoadModule('/scripts/render-boomerang.jsx');
  const body = render();
  let html = await readFile(path.join(root, 'dist/index.html'), 'utf8');
  assert.ok(html.includes('<div id="root"></div>'), 'Missing root marker');
  html = html.replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>');
  html = html.replace(/<title>[^<]*<\/title>/, '<title>Boomerang v0.1.0 Alpha — Local-first file sharing</title>');
  html = html.replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>\s*/g, '');
  html = html.replace('href="/llms.txt"', 'href="/apps/boomerang/llms.txt"');
  html = html.replaceAll('/sumeitideas-favicon', '/boomerang-favicon').replaceAll('/sumeitideas-apple-touch-icon', '/boomerang-apple-touch-icon');
  html = html.replace('</head>', `<meta name="description" content="Boomerang v0.1.0 Alpha is available for Windows 10+ and macOS 10.13+. Android 8+ is coming to Google Play. Explore local-first sharing and trusted-device pairing." />
    <link rel="canonical" href="https://sumeitideas.com/apps/boomerang/" />
    <meta property="og:title" content="Boomerang — Local-first file sharing" />
    <meta property="og:description" content="Boomerang v0.1.0 Alpha is available for Windows and macOS. Android is coming to Google Play." />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://sumeitideas.com/apps/boomerang/" />
    <meta property="og:image" content="https://sumeitideas.com/Boomerang_Logo.png" />
    <meta name="twitter:card" content="summary" />
  </head>`);
  const readable = body.replace(/<!--.*?-->/g, '');
  for (const name of ['AirDrop', 'Quick Share', 'LocalSend']) assert.ok(readable.includes('Boomerang vs ' + name));
  assert.equal((body.match(/<details[ >]/g) || []).length, 3);
  assert.ok(body.includes('Boomerang v0.1.0 is available now as an alpha release.'));
  for (const asset of ['Boomerang_english.msi', 'Boomerang_english.dmg']) {
    assert.ok(body.includes('https://github.com/ideas9009/Boomerang/releases/download/v0.1.0/' + asset));
  }
  assert.ok(!html.includes('property="og:url" content="https://sumeitideas.com/"'));
  await mkdir(path.join(root, 'dist/apps/boomerang'), { recursive: true });
  await writeFile(path.join(root, 'dist/apps/boomerang/index.html'), html);
  for (const file of ['robots.txt', 'llms.txt', 'apps/boomerang/llms.txt']) {
    const text = await readFile(path.join(root, 'dist', file), 'utf8');
    assert.ok(!text.includes('<div id="root"'), file + ' must not be SPA HTML');
  }
  console.log('Boomerang prerender verified: full product HTML, three native accordions, route metadata, static text files.');
} finally {
  await server.close();
}
