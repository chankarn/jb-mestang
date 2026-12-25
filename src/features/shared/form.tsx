import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { z } from 'zod';
import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import { Field, Input, Textarea } from '@/components/ui';
import type { Satang } from '@/domain/types';
import { MAX_SATANG, parseBaht } from '@/lib/money';

const MONEY_ERROR = {
  empty: 'กรอกจำนวนเงิน',
  not_positive: 'จำนวนเงินต้องมากกว่า 0',
  too_large: 'จำนวนเงินต้องไม่เกิน 99,999,999.99',
  invalid: 'ใส่ทศนิยมได้ไม่เกิน 2 ตำแหน่ง',
};

/** ช่องเงิน: กรอกเป็นบาท ได้ออกมาเป็นสตางค์ */
export const bahtSchema = z.number().nullable().transform((v, ctx): Satang => {
  const r = parseBaht(v ?? '');
  if (r.ok) return r.value;
  ctx.addIssue({ code: 'custom', message: MONEY_ERROR[r.error] });
  return z.NEVER;
});

/** เว้นว่างได้ = null */
export const optionalBahtSchema = z.number().nullable().transform((v, ctx): Satang | null => {
  if (v === null) return null;
  const r = parseBaht(v);
  if (r.ok) return r.value;
  ctx.addIssue({ code: 'custom', message: MONEY_ERROR[r.error] });
  return z.NEVER;
});

/** เงินตั้งต้น: ว่าง = 0 และติดลบได้ */
export const signedBahtSchema = z.number().nullable().transform((v, ctx): Satang => {
  if (!v) return 0;
  const r = parseBaht(Math.abs(v));
  if (r.ok) return v < 0 ? -r.value : r.value;
  ctx.addIssue({ code: 'custom', message: r.error === 'too_large' ? `ต้องอยู่ระหว่าง ±${(MAX_SATANG / 100).toLocaleString('en-US')}` : MONEY_ERROR[r.error] });
  return z.NEVER;
});

export const nameSchema = (what: string, max: number) => z.string().trim().min(1, `กรอก${what}`).max(max, `${what}ยาวได้ไม่เกิน ${max} ตัวอักษร`);
export const noteSchema = z.string().trim().max(500, 'หมายเหตุยาวได้ไม่เกิน 500 ตัวอักษร');

type Base<V extends FieldValues> = {
  // ชนิดหลังแปลงของแต่ละฟอร์มต่างกัน
  control: Control<V, any, any>;
  name: FieldPath<V>;
  label: string;
  hint?: string;
  /** คำอธิบายยาว เปิดด้วยไอคอน ? */
  help?: string;
};

export function BahtField<V extends FieldValues>({ control, name, label, hint, help, big, placeholder = '0', onEdit }: Base<V> & { big?: boolean; placeholder?: string; onEdit?: (v: number | null) => void }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} as="div" hint={hint} help={help} error={fieldState.error?.message}>
          <NumberInput
            aria-label={label}
            value={field.value}
            onChange={(v) => {
              field.onChange(v);
              onEdit?.(v);
            }}
            prefix="฿"
            hideButtons
            placeholder={placeholder}
            className={big ? 'h-16 [&_input]:text-3xl [&_input]:font-semibold' : undefined}
          />
        </Field>
      )}
    />
  );
}

export function TextField<V extends FieldValues>({ control, name, label, hint, maxLength, placeholder, multiline }: Base<V> & { maxLength: number; placeholder?: string; multiline?: boolean }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} hint={hint} error={fieldState.error?.message}>
          {multiline ? (
            <Textarea {...field} maxLength={maxLength} placeholder={placeholder} rows={3} />
          ) : (
            <Input {...field} maxLength={maxLength} placeholder={placeholder} autoComplete="off" />
          )}
        </Field>
      )}
    />
  );
}

export function DateField<V extends FieldValues>({ control, name, label, hint, min, max, clearable }: Base<V> & { min?: string; max?: string; clearable?: boolean }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} as="div" hint={hint} error={fieldState.error?.message}>
          <DatePicker aria-label={label} value={field.value} onChange={field.onChange} min={min} max={max} clearable={clearable} />
        </Field>
      )}
    />
  );
}
