// ปรับ docs/pipeline/kit.json ให้ใช้กับ Vite: รันหลัง resolve-kit.mjs ทุกครั้ง และก่อน install-kit.mjs
import fs from 'node:fs';
const f = 'docs/pipeline/kit.json';
const k = JSON.parse(fs.readFileSync(f, 'utf8'));
k.target = '.';
k.generated = [];
k.copy = k.copy.filter((c) => c.from !== 'postcss.config.mjs');
k.exclude = [...new Set([...(k.exclude || []), 'server.ts'])];
k.devDependencies = ['tailwindcss@^4.3.5', '@tailwindcss/vite@^4.3.5'];
k.scaffoldHints = ['Vite: ดู docs/SA_BLUEPRINT.md หัวข้อ 1 และ docs/pipeline/KIT_NOTES.md ไม่ใช้ create-next-app'];
// harmonize: true ของ kit เปลี่ยนสีรองที่ผู้ใช้เลือก (#C026D3 -> #B724C9)
k.brand.template = k.brand.template.replace('harmonize: true', 'harmonize: false');
k.projectOverride = 'kit-vite.mjs';
fs.writeFileSync(f, JSON.stringify(k, null, 2) + '\n');
console.log('kit.json ปรับเป็น Vite แล้ว');
