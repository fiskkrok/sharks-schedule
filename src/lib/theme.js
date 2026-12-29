import { assetName, teamColours } from './teams';

// --- colour maths (OKLCH, so lightening a navy keeps it a navy) -----------

const toLinear = (c) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const toGamma = (c) =>
  c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;

const hexToLinear = (hex) =>
  [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

export function hexToOklch(hex) {
  const [r, g, b] = hexToLinear(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: Math.atan2(B, A) };
}

export function oklchToHex({ L, C, h }) {
  // Pull chroma in until the colour exists in sRGB.
  for (let chroma = C; ; chroma = Math.max(0, chroma - 0.004)) {
    const a = chroma * Math.cos(h);
    const b = chroma * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    const fits = rgb.every((c) => c >= -0.0005 && c <= 1.0005);
    if (fits || chroma === 0) {
      return `#${rgb
        .map((c) => Math.round(toGamma(Math.min(1, Math.max(0, c))) * 255))
        .map((c) => c.toString(16).padStart(2, '0'))
        .join('')}`;
    }
  }
}

const luminance = (hex) => {
  const [r, g, b] = hexToLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Nudge a colour lighter or darker until it is readable on `surface`. */
export function legibleOn(surface, hex, target = 4.5) {
  const direction = luminance(surface) > 0.4 ? -1 : 1;
  const colour = hexToOklch(hex);
  let result = hex;
  while (contrast(result, surface) < target && colour.L > 0 && colour.L < 1) {
    colour.L = Math.min(1, Math.max(0, colour.L + direction * 0.01));
    result = oklchToHex(colour);
  }
  return result;
}

// --- theme ----------------------------------------------------------------

export function buildTheme(abbrev, mode) {
  const colours = teamColours(abbrev);
  const { h, C } = hexToOklch(colours.accent);
  const tint = (L, chroma) => oklchToHex({ L, C: Math.min(C, chroma), h });

  const dark = mode === 'dark';
  const page = dark ? tint(0.205, 0.022) : tint(0.982, 0.004);
  const raised = dark ? tint(0.255, 0.026) : '#ffffff';
  // Text sits on both surfaces, so fit it to the one with less contrast.
  const hardest = dark ? raised : page;

  return {
    body: colours.body,
    'on-body': ['#ffffff', '#0d0d0d'].sort(
      (a, b) => contrast(b, colours.body) - contrast(a, colours.body)
    )[0],
    number: colours.number,
    trim: colours.trim,
    'stripe-1': colours.stripes[0],
    'stripe-2': colours.stripes[1],
    'stripe-3': colours.stripes[2],
    page,
    raised,
    line: dark ? tint(0.36, 0.028) : tint(0.895, 0.01),
    ink: dark ? tint(0.96, 0.006) : tint(0.22, 0.02),
    muted: legibleOn(hardest, tint(dark ? 0.72 : 0.5, 0.02)),
    accent: legibleOn(hardest, colours.accent),
    quiet: dark ? tint(0.46, 0.025) : tint(0.8, 0.015),
  };
}

const favicon = (
  { body, 'on-body': ink, 'stripe-1': s1, 'stripe-2': s2 },
  number
) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="c"><rect width="64" height="64" rx="12"/></clipPath><g clip-path="url(#c)"><path fill="${body}" d="M0 0h64v64H0z"/><path fill="${s1}" d="M0 49h64v8H0z"/><path fill="${s2}" d="M0 52h64v2H0z"/><text x="32" y="41" text-anchor="middle" font-family="Arial Narrow,Arial,sans-serif" font-weight="900" font-size="38" fill="${ink}">${number ?? ''}</text></g></svg>`
  )}`;

export function applyTheme({ team, number, mode }) {
  const theme = buildTheme(team, mode);
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme)) {
    root.style.setProperty(`--${name}`, value);
  }
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
  const link = (selector, name, value) =>
    document.querySelector(selector)?.setAttribute(name, value);
  link('meta[name="theme-color"]', 'content', theme.body);
  link('link[rel="icon"]', 'href', favicon(theme, number));
  // What the phone uses when the app is added to the home screen.
  const file = assetName(team);
  link('link[rel="apple-touch-icon"]', 'href', `/icons/${file}-180.png`);
  link('link[rel="manifest"]', 'href', `/manifests/${file}.webmanifest`);
}
