import { BarsChart } from '@/components/charts/BarsChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { DonutChart } from '@/components/charts/DonutChart';
import { formatCompact, seriesTable, type Series } from '@/components/charts/theme';
import { useData } from '@/data/live';
import { categorySlot } from '@/data/seed';
import { expenseByCategory, monthlySeries } from '@/domain/ledger';
import type { Month } from '@/domain/types';
import { formatBaht, toBaht } from '@/lib/money';
import { thaiMonth, thaiMonthShort } from '@/lib/thai-date';

const SERIES: Series[] = [
  { key: 'income', label: 'รายรับ', slot: 0 },
  { key: 'expense', label: 'รายจ่าย', slot: 1 },
];
const baht = (n: number) => formatBaht(Math.round(n * 100));

export default function Charts({ month }: { month: Month }) {
  const { ledger, categoryName } = useData();
  const months = monthlySeries(ledger, month, 6);
  const bars = months.map((m) => ({ month: thaiMonthShort(m.month), income: toBaht(m.income), expense: toBaht(m.expense) }));
  const byCategory = expenseByCategory(ledger, month);
  const total = byCategory.reduce((a, c) => a + c.amount, 0);

  // 5 หมวดแรกแยกชิ้น ที่เหลือรวมกับหมวด "อื่นๆ" เป็นชิ้นเดียว ตารางยังแสดงครบทุกหมวด
  const main = byCategory.filter((c) => c.categoryId !== 'cat:other-expense').slice(0, 5);
  const rest = total - main.reduce((a, c) => a + c.amount, 0);
  const merged = byCategory.length - main.length > 1;
  const slices = main.map((c) => ({ label: categoryName(c.categoryId), value: toBaht(c.amount), slot: categorySlot(c.categoryId) }));
  if (rest > 0) slices.push({ label: merged ? 'หมวดอื่นรวมกัน' : categoryName('cat:other-expense'), value: toBaht(rest), slot: categorySlot('cat:other-expense') });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        title="รายรับเทียบรายจ่าย"
        description="6 เดือนล่าสุด"
        empty={months.every((m) => m.income === 0 && m.expense === 0)}
        emptyText="จดรายการแรกเพื่อเริ่มเห็นกราฟ"
        table={seriesTable(bars, 'month', SERIES, { xLabel: 'เดือน', format: baht })}
      >
        <BarsChart data={bars} xKey="month" series={SERIES} valueFormat={baht} height={240} />
      </ChartCard>
      <ChartCard
        title="รายจ่ายตามหมวด"
        description={thaiMonth(month)}
        empty={byCategory.length === 0}
        emptyText="เดือนนี้ยังไม่มีรายจ่าย"
        table={{ columns: ['หมวด', 'รายจ่าย'], rows: byCategory.map((c) => [categoryName(c.categoryId), formatBaht(c.amount)]) }}
      >
        <DonutChart
          data={slices}
          valueFormat={baht}
          centerValue={`฿${formatCompact(toBaht(total))}`}
          size={168}
        />
      </ChartCard>
    </div>
  );
}
