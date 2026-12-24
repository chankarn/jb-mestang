import { ciStyleCss } from '@/lib/ci-css';

/** สีแบรนด์ (CI): [สีหลัก, สีรอง, สีตกแต่ง] — import จาก ci-css (ไม่ใช่ ci-store) เพราะ root layout เป็น server component */
export const BRAND_CSS = ciStyleCss({ colors: ['#4F46E5','#C026D3','#0EA5E9'], harmonize: false, active: true }) ?? '';
