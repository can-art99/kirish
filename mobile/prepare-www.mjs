// Web oyununu (depo kökü) Capacitor için mobile/www içine kopyalar.
// - three.js r128 ve GLTFLoader CDN yerine uygulamanın içine gömülür (çevrimdışı çalışır)
// - Google Fonts yerine yerel Fredoka yazı tipi kullanılır
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const www = join(here, 'www');
const nm = join(here, 'node_modules');

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

// 1) Oyun dosyaları
for (const f of ['art', 'software.js', 'realism.js', 'vadi.webp', 'gece.webp', 'models', 'ses', 'esinti-fx.js', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo.svg']) {
  const src = join(root, f);
  if (existsSync(src)) cpSync(src, join(www, f), { recursive: true });
}

// 2) three.js r128 (web sürümüyle aynı)
const v3 = join(www, 'vendor', 'three');
mkdirSync(v3, { recursive: true });
cpSync(join(nm, 'three', 'build', 'three.min.js'), join(v3, 'three.min.js'));
cpSync(join(nm, 'three', 'examples', 'js', 'loaders', 'GLTFLoader.js'), join(v3, 'GLTFLoader.js'));

// 3) Yazı tipi (Türkçe karakterler için latin + latin-ext)
const fontsDir = join(www, 'vendor', 'fonts');
mkdirSync(fontsDir, { recursive: true });
const ranges = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
};
let css = '';
for (const w of [500, 600, 700]) for (const sub of ['latin', 'latin-ext']) {
  const file = `fredoka-${sub}-${w}-normal.woff2`;
  cpSync(join(nm, '@fontsource', 'fredoka', 'files', file), join(fontsDir, file));
  css += `@font-face{font-family:'Fredoka';font-style:normal;font-display:swap;font-weight:${w};src:url(${file}) format('woff2');unicode-range:${ranges[sub]}}\n`;
}
writeFileSync(join(fontsDir, 'fonts.css'), css);

// 4) index.html'i uygulamaya uyarla
let html = readFileSync(join(root, 'index.html'), 'utf8');
const swap = (from, to, label) => {
  if (!html.includes(from)) throw new Error('index.html içinde bulunamadı: ' + label);
  html = html.split(from).join(to);
};
swap('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', './vendor/three/three.min.js', 'three');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', './vendor/three/GLTFLoader.js', 'GLTFLoader');
html = html.replace(/<link rel="preconnect"[^>]*fonts\.g[^>]*>\s*/g, '');
html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, '<link href="vendor/fonts/fonts.css" rel="stylesheet">');
if (html.includes('fonts.googleapis.com')) throw new Error('Google Fonts bağlantısı kaldırılamadı');
if (/https:\/\/(cdn|cdnjs)\./.test(html)) throw new Error('CDN bağlantısı kaldı');
writeFileSync(join(www, 'index.html'), html);

console.log('www hazır:', www);

