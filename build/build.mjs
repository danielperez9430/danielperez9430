// Draws every image of the profile README. Text becomes paths, because GitHub
// does not load fonts inside an SVG. Run: npm install && npm run build
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'

const INK = '#1c1b1b', BONE = '#fcf9f8', RED = '#ff3e3e', YELLOW = '#fdd400', TEAL = '#00c2ba'
const root = new URL('..', import.meta.url)
const font = (pkg, file) => {
  const b = readFileSync(new URL(`node_modules/@fontsource/${pkg}/files/${file}`, root))
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
}
const F = {
  head: font('hanken-grotesk', 'hanken-grotesk-latin-800-normal.woff'),
  body: font('inter', 'inter-latin-500-normal.woff'),
  mono: font('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff'),
}
const opts = (size, track) => ({ kerning: true, features: false, letterSpacing: track / size })
const width = (f, s, size, track = 0) =>
  F[f].getAdvanceWidth(s, size, opts(size, 0)) + track * s.length
// Letters one by one when tracked, so spacing works in every opentype.js version.
const text = (f, s, x, y, size, fill, { track = 0, extra = '' } = {}) => {
  let d = ''
  if (!track) d = F[f].getPath(s, x, y, size, opts(size, 0)).toPathData(1)
  else for (let i = 0; i < s.length; i++) {
    const before = F[f].getAdvanceWidth(s.slice(0, i + 1), size, opts(size, 0)) - F[f].getAdvanceWidth(s[i], size)
    d += F[f].getPath(s[i], x + before + track * i, y, size).toPathData(1)
  }
  return `<path fill="${fill}" d="${d}"${extra}/>`
}
const svg = (w, h, label, body, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${css && `<style>${css}</style>`}${body}</svg>\n`
const save = (name, s) => writeFileSync(new URL(`assets/${name}.svg`, root), s)
// Solid block with a hard shadow, the Pepebits look.
const block = (x, y, w, h, fill, line, shadow, off = 10) =>
  `<rect x="${x + off}" y="${y + off}" width="${w}" height="${h}" fill="${shadow}"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${line}" stroke-width="4"/>`

const themes = {
  light: { bg: BONE, fg: INK, shadow: INK, muted: '#5d5958' },
  dark: { bg: INK, fg: BONE, shadow: RED, muted: '#bdb7b5' },
}

// ---------- Banner ----------
const shipped = [
  ['tapbits', 'loyalty cards'], ['outlook-mcp', 'mail for AI'], ['multi-cdn', 'sites stay up'],
  ['replybits', 'comment to DM'], ['pocket-agents', 'agents on a VPS'],
]
const typing = `
.l{animation:in .01s linear both}
.c{animation:blink 1s steps(1) 12}
@keyframes in{from{opacity:0}to{opacity:1}}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.l,.c{animation:none}}`
const terminal = (x, y, w, h, size) => {
  const step = (h - 64) / 7.4, col = x + 32 + width('mono', 'pocket-agents  ', size)
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#111010" stroke="${BONE}" stroke-width="3"/>` +
    `<path d="M${x} ${y + 42}h${w}" stroke="${BONE}" stroke-width="3"/>` +
    [RED, YELLOW, TEAL].map((c, i) => `<rect x="${x + 20 + i * 26}" y="${y + 14}" width="14" height="14" fill="${c}"/>`).join('')
  const row = i => y + 42 + step * (i + 0.95)
  const cmd = '$ ls shipped/'
  const cw = width('mono', 'a', size)
  ;[...cmd].forEach((ch, i) => {
    if (ch !== ' ') s += text('mono', ch, x + 32 + cw * i, row(0), size, i ? BONE : TEAL, { extra: ` class="l" style="animation-delay:${(i < 2 ? 0 : 0.4 + i * 0.07).toFixed(2)}s"` })
  })
  shipped.forEach(([n, d], i) => {
    s += `<g class="l" style="animation-delay:${(1.7 + i * 0.35).toFixed(2)}s">` +
      text('mono', n, x + 32, row(i + 1), size, YELLOW) + text('mono', d, col, row(i + 1), size, '#bdb7b5') + '</g>'
  })
  s += `<g class="l" style="animation-delay:3.6s">` + text('mono', '$', x + 32, row(6), size, TEAL) +
    `<rect class="c" x="${x + 32 + cw * 2}" y="${row(6) - size * 0.8}" width="${cw}" height="${size}" fill="${RED}"/></g>`
  return s
}
const name = (x, y, size, fg) => {
  const t = -size * 0.03
  const end = x + width('head', 'Daniel Pérez', size, t)
  const sq = size * 0.26
  return text('head', 'Daniel Pérez', x, y, size, fg, { track: t }) +
    `<rect x="${end + size * 0.14}" y="${y - sq}" width="${sq}" height="${sq}" fill="${RED}"/>`
}
const label = 'Daniel Pérez, Full Stack Developer. I build products, MCP servers and self-hosted tools.'
for (const [k, t] of Object.entries(themes)) {
  save(`banner-${k}`, svg(1280, 420, label,
    block(2, 2, 1264, 404, t.bg, t.fg, t.shadow) +
    text('mono', 'FULL STACK DEVELOPER', 56, 112, 24, t.muted, { track: 2 }) +
    name(52, 214, 88, t.fg) +
    text('body', 'I build products, MCP servers', 56, 282, 32, t.fg) +
    text('body', 'and self-hosted tools.', 56, 326, 32, t.fg) +
    terminal(692, 52, 526, 304, 21), typing))
  // One mobile version: GitHub breaks media queries that mix width and theme.
  if (k === 'dark') save('banner-mobile-dark', svg(720, 780, label,
    block(2, 2, 704, 764, t.bg, t.fg, t.shadow) +
    text('mono', 'FULL STACK DEVELOPER', 46, 92, 28, t.muted, { track: 2 }) +
    name(42, 194, 92, t.fg) +
    text('body', 'I build products, MCP servers', 46, 268, 38, t.fg) +
    text('body', 'and self-hosted tools.', 46, 318, 38, t.fg) +
    terminal(46, 372, 616, 346, 25), typing))
}

// ---------- TapBits ----------
const BROWN = '#7b2318', GOLD = '#f2c14e'
const waves = (x, y, s, fg) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${fg}" stroke-width="4.5">` +
  '<path d="M20.71 14.81A12 12 0 0 1 20.71 33.19"/><path d="M25.21 9.45A19 19 0 0 1 25.21 38.55"/><path d="M29.71 4.08A26 26 0 0 1 29.71 43.92"/>' +
  `<rect x="9" y="20" width="8" height="8" fill="${RED}" stroke="none"/></g>`
const cup = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">` +
  '<path d="M-14-2H9V6a9 9 0 0 1-9 9H-5a9 9 0 0 1-9-9Z" fill="' + INK + '"/><path d="M10 1h3a5 5 0 0 1 0 9H9"/><path d="M-7-9v-5M2-9v-5"/></g>'
const gift = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round">` +
  '<path d="M-13-1H13V14H-13ZM-16-8H16V-1H-16ZM0-8V14M0-8C-12-8-10-19 0-8C10-19 12-8 0-8"/></g>'
const pass = (x, y, rot) => {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="10" y="10" width="440" height="330" rx="22" fill="${INK}"/>` +
    `<rect width="440" height="330" rx="22" fill="${BROWN}" stroke="${INK}" stroke-width="4"/>` +
    text('head', 'Café Lareira', 32, 62, 34, BONE) + text('mono', 'STAMPS', 330, 38, 16, GOLD) + text('head', '7/8', 330, 74, 34, BONE)
  for (let i = 0; i < 8; i++) {
    const cx = 74 + (i % 4) * 97, cy = 144 + (i > 3) * 92
    s += i < 7
      ? `<g class="s" style="animation-delay:${(0.3 + i * 0.18).toFixed(2)}s"><circle cx="${cx}" cy="${cy}" r="37" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>${cup(cx, cy)}</g>`
      : `<circle cx="${cx}" cy="${cy}" r="37" fill="none" stroke="${GOLD}" stroke-width="4" stroke-dasharray="9 8"/>${gift(cx, cy)}`
  }
  return s + text('body', 'One more and the coffee is on us', 32, 308, 20, BONE) + '</g>'
}
const pop = `.s{animation:pop .35s ease-out both;transform-box:fill-box;transform-origin:center}
@keyframes pop{from{opacity:0;transform:scale(1.5)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.s{animation:none}}`
const tl = 'TapBits: digital loyalty cards for small shops, in Apple Wallet and Google Wallet. Works with Claude, ChatGPT and Microsoft 365 Copilot.'
const button = (x, y, size) => {
  const w = width('mono', 'tapbits.app', size) + size * 1.8, h = size * 2.1
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${INK}"/>` + text('mono', 'tapbits.app', x + size * 0.9, y + h * 0.64, size, BONE)
}
for (const [k, t] of Object.entries(themes)) {
  const sh = k === 'dark' ? BONE : INK
  save(`tapbits-${k}`, svg(1280, 500, tl,
    block(2, 2, 1264, 484, YELLOW, INK, sh) + waves(44, 44, 1.5, INK) + text('head', 'TapBits', 128, 100, 56, INK, { track: -1.5 }) +
    text('head', 'The loyalty card that', 54, 194, 52, INK, { track: -1 }) +
    text('head', 'lives in your wallet app', 54, 252, 52, INK, { track: -1 }) +
    text('body', 'For small shops, in Apple Wallet and Google Wallet.', 56, 310, 25, INK) +
    text('body', 'Works with Claude, ChatGPT and Microsoft 365 Copilot.', 56, 348, 25, INK) +
    button(56, 386, 26) + pass(770, 92, -4), pop))
  if (k === 'light') save('tapbits-mobile-light', svg(720, 960, tl,
    block(2, 2, 704, 944, YELLOW, INK, sh) + waves(36, 40, 1.6, INK) + text('head', 'TapBits', 126, 101, 62, INK, { track: -1.5 }) +
    text('head', 'The loyalty card that', 46, 202, 60, INK, { track: -1.5 }) +
    text('head', 'lives in your wallet app', 46, 268, 60, INK, { track: -1.5 }) +
    text('body', 'For small shops, in Apple Wallet', 46, 334, 34, INK) + text('body', 'and Google Wallet. Works with Claude,', 46, 380, 34, INK) +
    text('body', 'ChatGPT and Microsoft 365 Copilot.', 46, 426, 34, INK) +
    button(46, 462, 34) + pass(128, 584, -3), pop))
}

// ---------- Project cards ----------
const projects = [
  ['outlook-mcp', 'MCP', TEAL, 'Your Outlook mailbox inside', 'Claude, Codex and other AI tools.'],
  ['ghost-connector', 'AI', TEAL, 'AI editors that finish your Ghost', 'drafts. You press publish.'],
  ['pocket-agents', 'AI', TEAL, 'Coding agents on your own server,', 'steered from your phone.'],
  ['multi-cdn', 'INFRA', RED, 'Keeps your sites online when', 'Cloudflare IPs get blocked.'],
  ['replybits', 'SELF-HOSTED', YELLOW, 'Someone comments on Instagram,', 'they get your link by message.', 'ReplyBits'],
  ['search-builder', 'LIBRARY', YELLOW, 'Headless search bars with filters,', 'for Vue and React.'],
  ['o2cloud-cli', 'CLI', YELLOW, 'Your O2 Cloud storage,', 'from the terminal.'],
  ['server-toolkit', 'INFRA', RED, 'Bash scripts to set up and', 'look after a VPS.'],
]
for (const [slug, tag, color, a, b, title = slug] of projects) {
  const raw = readFileSync(new URL(`build/logos/${slug}.svg`, root), 'utf8')
  const vb = raw.match(/viewBox="([^"]+)"/)[1]
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<!--[\s\S]*?-->/g, '')
  const prop = /\.ink\{stroke/.test(raw) ? 'stroke' : 'fill'
  for (const [k, t] of Object.entries(themes)) {
    const tw = width('mono', tag, 20, 1) + 24
    save(`${slug}-${k}`, svg(800, 270, `${title}: ${a} ${b}`,
      block(2, 2, 786, 256, t.bg, t.fg, k === 'dark' ? '#5d5958' : INK, 8) +
      `<svg x="38" y="36" width="84" height="84" viewBox="${vb}">${inner.replaceAll('class="ink"', `${prop}="${t.fg}"`)}</svg>` +
      text('head', title, 148, 96, 50, t.fg, { track: -1.2 }) +
      `<rect x="${762 - tw}" y="26" width="${tw}" height="34" fill="${color}"/>` + text('mono', tag, 762 - tw + 12, 50, 20, INK, { track: 1 }) +
      text('body', a, 40, 172, 34, t.fg) + text('body', b, 40, 218, 34, t.fg)))
  }
}
