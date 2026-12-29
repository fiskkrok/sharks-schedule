import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
import { TEAMS, teamColours } from '../src/lib/teams.js';
import { buildTheme } from '../src/lib/theme.js';

const SIZES = [180, 192, 512]; // 180 is the iPhone, the others Android
const NAMES = [...Object.keys(TEAMS), 'none'];

/** His initials on the team's sweater. Letters stay inside Android's mask. */
export function iconSvg(name) {
  const { body, number, trim, stripes } = teamColours(name);
  const letters =
    'M116 104h132v54h-39v168h-54V158h-39zM282 104h54v168h64v54H282z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <path fill="${body}" d="M0 0h512v512H0z"/>
    <path d="${letters}" fill="${trim}" stroke="${trim}" stroke-width="26" stroke-linejoin="round"/>
    <path d="${letters}" fill="${number}"/>
    <path fill="${stripes[0]}" d="M0 376h512v30H0z"/>
    <path fill="${stripes[1]}" d="M0 406h512v30H0z"/>
    <path fill="${stripes[2]}" d="M0 436h512v30H0z"/>
  </svg>`;
}

const iconPng = (name, size) =>
  new Resvg(iconSvg(name), {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false }, // no text in it, and loading them is slow
  })
    .render()
    .asPng();

export function manifest(name) {
  const icon = (size, purpose) => ({
    src: `/icons/${name}-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose,
  });
  return {
    id: '/', // the same app whichever team's manifest it came from
    name: 'Timothy Liljegren',
    short_name: 'Liljegren',
    start_url: '/',
    display: 'standalone',
    background_color: buildTheme(name, 'light').page,
    theme_color: teamColours(name).body,
    icons: [icon(192, 'any'), icon(512, 'any'), icon(512, 'maskable')],
  };
}

const FILES = new Map(
  NAMES.flatMap((name) => [
    [
      `manifests/${name}.webmanifest`,
      () => [JSON.stringify(manifest(name)), 'application/manifest+json'],
    ],
    ...SIZES.map((size) => [
      `icons/${name}-${size}.png`,
      () => [iconPng(name, size), 'image/png'],
    ]),
  ])
);

/**
 * Makes what a phone needs to install the app: an icon and a manifest in every
 * team's colours, and the service worker with its list of files to keep.
 */
export function homeScreen() {
  return {
    name: 'home-screen',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = FILES.get(request.url.slice(1).split('?')[0]);
        if (!file) return next();
        const [body, type] = file();
        response.setHeader('Content-Type', type);
        return response.end(body);
      });
    },
    async generateBundle(_, bundle) {
      for (const [fileName, make] of FILES) {
        this.emitFile({ type: 'asset', fileName, source: make()[0] });
      }
      const keep = Object.keys(bundle).filter(
        (file) =>
          /\.(js|css)$/.test(file) ||
          // Other scripts (Greek, Cyrillic) are only fetched if ever needed.
          /-latin(-ext)?-wght.*\.woff2$/.test(file)
      );
      const files = ['/', ...keep.map((file) => `/${file}`)];
      const version = createHash('sha256').update(files.join()).digest('hex');
      const source = (await readFile('src/sw.js', 'utf8'))
        .replace('__VERSION__', version.slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
