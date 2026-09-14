import { favicons } from 'favicons';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const source = 'public/sumeitideas-logo.png';
const outputDir = 'public';

const config = {
  path: '/',
  appName: 'sumeitideas',
  appShortName: 'sumeitideas',
  appDescription: 'Portfolio of apps and projects by sumeitideas.',
  background: '#0a0a0c',
  theme_color: '#8C7BFF',
  icons: {
    android: false,
    appleIcon: true,
    appleStartup: false,
    favicons: true,
    windows: false,
    yandex: false,
  },
};

const response = await favicons(source, config);

for (const image of response.images) {
  const dest = join(outputDir, `sumeitideas-${image.name}`);
  await writeFile(dest, image.contents);
  console.log('wrote', dest);
}

for (const file of response.files) {
  const dest = join(outputDir, `sumeitideas-${file.name}`);
  await writeFile(dest, file.contents);
  console.log('wrote', dest);
}

console.log('\n--- Paste the following into index.html <head> ---\n');
const html = response.html.map(tag => tag.replace(/href="\/(.*?)"/, 'href="/sumeitideas-$1"'));
console.log(html.join('\n'));
