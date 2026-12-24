import { useLocation } from 'react-router';

/** แทน next/navigation (kit ใช้แค่ตัวนี้) */
export const usePathname = () => useLocation().pathname;
