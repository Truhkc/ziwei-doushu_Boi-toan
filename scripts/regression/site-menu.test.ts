/** Menu của trang tĩnh kinh-dich.html chép tay từ lib/sections.ts: giữ hai bên khớp nhau. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SECTIONS } from '../../lib/sections';

const html = readFileSync('public/kinh-dich.html', 'utf8');
const nav = html.slice(html.indexOf('<details class="site-menu">'), html.indexOf('</details>'));
const links = [...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m => [m[1], m[2]]);

assert.deepEqual(links, [['/', 'Trang chủ'], ...SECTIONS.vi.map(s => [s.href, s.name])]);
assert.deepEqual(SECTIONS.zh.map(s => s.href), SECTIONS.vi.map(s => s.href));
console.log('[site-menu] menu trang tĩnh khớp menu chung');
