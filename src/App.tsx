import {
  ArrowLeftRight, BriefcaseBusiness, DatabaseBackup, LayoutDashboard, Plus, ReceiptText, Repeat, Settings, Tags, Target, Wallet,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { AppShell, type NavGroup } from '@/components/AppShell';
import { useShortcut } from '@/components/Kbd';
import { EmptyState } from '@/components/EmptyState';
import { dismissToast } from '@/lib/toast-store';
import { toast } from '@/components/feedback';
import { Button } from '@/components/ui';
import { db } from '@/data/db';
import { DataProvider, useData } from '@/data/live';
import { postDueRecurring } from '@/data/post-due';
import { overdueDays } from '@/domain/jobs';
import type { Transaction } from '@/domain/types';
import Dashboard from '@/features/dashboard/Dashboard';
import { FatalError } from '@/features/shared/ErrorBoundary';
import { page, preloadPages } from '@/features/shared/page-loader';
import { PageSkeleton } from '@/features/shared/Page';
import { useDialog } from '@/features/shared/hooks';
import { EntryContext } from '@/features/transactions/entry-context';
import { useAppUpdate } from '@/platform/update';

const loadEntry = () => import('@/features/transactions/EntryDialog');
const CommandPalette = lazy(() => import('@/components/CommandPalette').then((m) => ({ default: m.CommandPalette })));
const Onboarding = lazy(() => import('@/features/onboarding/Onboarding'));
const Transactions = page(() => import('@/features/transactions/Transactions'));
const Jobs = page(() => import('@/features/jobs/Jobs'));
const RecurringPage = page(() => import('@/features/recurring/RecurringPage'));
const Goals = page(() => import('@/features/goals/Goals'));
const Categories = page(() => import('@/features/categories/Categories'));
const Tax = page(() => import('@/features/tax/Tax'));
const Backup = page(() => import('@/features/backup/Backup'));
const SettingsPage = page(() => import('@/features/settings/SettingsPage'));

function navGroups(pending: number, overdue: number): NavGroup[] {
  return [
    {
      items: [
        { href: '/', label: 'ภาพรวม', icon: <LayoutDashboard size={18} />, match: 'exact' },
        { href: '/transactions', label: 'รายการ', icon: <ArrowLeftRight size={18} />, badge: pending || undefined },
        { href: '/jobs', label: 'รายได้เสริม', icon: <BriefcaseBusiness size={18} />, badge: overdue || undefined },
      ],
    },
    {
      label: 'วางแผน',
      items: [
        { href: '/recurring', label: 'รายการประจำ', icon: <Repeat size={18} /> },
        { href: '/goals', label: 'เป้าออม', icon: <Target size={18} /> },
        { href: '/categories', label: 'หมวดและงบ', icon: <Tags size={18} /> },
      ],
    },
    {
      label: 'ข้อมูล',
      items: [
        { href: '/tax', label: 'สรุปภาษี', icon: <ReceiptText size={18} /> },
        { href: '/backup', label: 'สำรองและรวมข้อมูล', icon: <DatabaseBackup size={18} /> },
        { href: '/settings', label: 'ตั้งค่า', icon: <Settings size={18} /> },
      ],
    },
  ];
}

function useUpdateToast() {
  const { ready, apply } = useAppUpdate();
  useEffect(() => {
    if (!ready) return;
    const id = toast.info('มีเวอร์ชันใหม่', { description: 'กดอัปเดตเมื่อพร้อม ข้อมูลเดิมอยู่ครบ', duration: Infinity, action: { label: 'อัปเดต', onClick: apply } });
    return () => dismissToast(id);
  }, [ready, apply]);
}

function Shell() {
  const { today, profile, transactions, jobs } = useData();
  const location = useLocation();
  const navigate = useNavigate();
  const entry = useDialog<Transaction>();
  // ไม่ใช้ lazy() กับฟอร์มนี้: React หน่วงการแสดงผลหลัง Suspense ราว 300 ms แม้โหลดไว้แล้ว
  const [Entry, setEntry] = useState<Awaited<ReturnType<typeof loadEntry>>['default'] | null>(null);
  const showEntry = entry.show;
  const openEntry = useCallback((t?: Transaction) => {
    showEntry(t);
    loadEntry().then((m) => setEntry(() => m.default), () => toast.error('เปิดฟอร์มไม่ได้', { description: 'ลองโหลดแอปใหม่' }));
  }, [showEntry]);
  const [command, setCommand] = useState(false);
  useShortcut('k', () => setCommand((v) => !v));

  useEffect(() => {
    postDueRecurring(today).then(
      ({ posted, pending }) => {
        if (posted) toast.success(`ลงรายการประจำให้แล้ว ${posted} รายการ`);
        if (pending) toast.info(`มี ${pending} รายการรอยืนยันยอด`);
      },
      (e) => {
        console.error(e);
        toast.error('ลงรายการประจำไม่สำเร็จ', { description: 'ลองปิดแล้วเปิดแอปใหม่' });
      },
    );
  }, [today]);

  // โหลดฟอร์มและหน้าอื่นไว้ล่วงหน้า กดครั้งแรกจะได้ไม่ต้องรอ
  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEntry().then((m) => setEntry(() => m.default), () => {});
      void preloadPages();
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const nav = useMemo(
    () => navGroups(
      transactions.filter((t) => t.deletedAt === null && t.status === 'pending').length,
      jobs.filter((j) => overdueDays(j, today) > 0).length,
    ),
    [transactions, jobs, today],
  );

  return (
    <EntryContext.Provider value={openEntry}>
      <AppShell
        brand={{ name: 'มีตังค์', mark: <Wallet size={18} /> }}
        nav={nav}
        user={{ name: profile?.displayName || 'ฉัน' }}
        userMenu={[
          { label: 'ตั้งค่า', icon: <Settings size={15} />, href: '/settings' },
          { label: 'สำรองและรวมข้อมูล', icon: <DatabaseBackup size={15} />, href: '/backup' },
        ]}
        onCommand={() => setCommand(true)}
        commandLabel="ค้นหาเมนู…"
      >
        <Suspense fallback={<PageSkeleton />}>
          <Routes location={location}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/recurring" element={<RecurringPage />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/tax" element={<Tax />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<EmptyState kind="notfound" card action={<Button onClick={() => navigate('/')}>กลับหน้าภาพรวม</Button>} />} />
          </Routes>
        </Suspense>
      </AppShell>

      {!entry.open && (location.pathname === '/' || location.pathname === '/transactions') && (
        <Button
          className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 h-14 shadow-lift lg:hidden"
          onClick={() => openEntry()}
        >
          <Plus size={20} /> จดรายการ
        </Button>
      )}
      <Suspense fallback={null}>
        {Entry && entry.key > 0 && <Entry key={entry.key} open={entry.open} entry={entry.value} onClose={entry.close} />}
        {command && (
          <CommandPalette
            open
            onOpenChange={setCommand}
            placeholder="พิมพ์ชื่อเมนูหรือสิ่งที่อยากทำ…"
            items={[
              { id: 'new', label: 'จดรายการ', group: 'ทำทันที', icon: <Plus size={16} />, onSelect: () => openEntry() },
              ...nav.flatMap((g) => g.items.map((i) => ({ id: i.href, label: i.label, group: 'ไปที่', icon: i.icon, onSelect: () => void navigate(i.href) }))),
            ]}
          />
        )}
      </Suspense>
    </EntryContext.Provider>
  );
}

function Gate() {
  const { profile } = useData();
  useUpdateToast();
  if (profile) return <Shell />;
  return (
    <Suspense fallback={null}>
      <Onboarding />
    </Suspense>
  );
}

const splash = (
  <div className="mx-auto max-w-6xl p-6">
    <PageSkeleton />
  </div>
);

export default function App() {
  const [state, setState] = useState<'opening' | 'ready' | Error>('opening');
  useEffect(() => {
    db.open().then(
      () => setState('ready'),
      (e: unknown) => setState(e instanceof Error ? e : new Error(String(e))),
    );
  }, []);
  if (state instanceof Error) return <FatalError error={state} />;
  if (state === 'opening') return splash;
  return (
    <DataProvider fallback={splash}>
      <Gate />
    </DataProvider>
  );
}
