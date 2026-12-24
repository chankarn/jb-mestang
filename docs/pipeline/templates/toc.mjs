// เติมสารบัญพร้อมช่วงบรรทัดระหว่าง <!-- TOC --> และ <!-- /TOC --> : node toc.mjs <file.md>
import fs from 'node:fs';
const f = process.argv[2];
const src = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/<!-- TOC -->[\s\S]*?<!-- \/TOC -->/, '<!-- TOC -->');
const heads = (ls) => { let code = false; return ls.flatMap((l, i) => { if (/^```/.test(l)) code = !code; const m = !code && l.match(/^## (.+)/); return m && m[1] !== 'สารบัญ' ? [[m[1], i + 1]] : []; }); };
const n = heads(src.split('\n')).length;
const build = (hs, total) => ['<!-- TOC -->', '', '| หัวข้อ | บรรทัด |', '|---|---|', ...hs.map(([t, s], i) => `| ${t} | ${s}–${i + 1 < hs.length ? hs[i + 1][1] - 1 : total} |`), '', '<!-- /TOC -->'].join('\n');
const draft = src.replace('<!-- TOC -->', () => build(Array.from({ length: n }, () => ['x', 1]), 1));
const ls = draft.replace(/\n$/, '').split('\n');
fs.writeFileSync(f, src.replace('<!-- TOC -->', () => build(heads(ls), ls.length)));
console.log(f, n, 'sections');
