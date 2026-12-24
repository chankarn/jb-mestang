import { createContext, useContext } from 'react';
import type { Transaction } from '@/domain/types';

/** เปิดฟอร์มจดรายการจากหน้าไหนก็ได้ ส่งรายการมา = แก้ไขหรือยืนยันยอด */
export const EntryContext = createContext<(entry?: Transaction) => void>(() => {});
export const useOpenEntry = () => useContext(EntryContext);
