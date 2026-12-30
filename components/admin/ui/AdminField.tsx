import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { TONE_STYLES } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

/**
 * Admin input / select / textarea için ortak sınıflar. Girdiye doğrudan
 * `className={ADMIN_CONTROL_CLASS}` olarak verilir (AdminField içinde ya da tek başına).
 */
export const ADMIN_CONTROL_CLASS =
  'w-full min-h-[44px] rounded-btn border border-line bg-white px-3 text-ink placeholder:text-muted focus:border-brand-700 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-alm-red-ink';

interface ControlProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
}

interface AdminFieldProps {
  label: string;
  /** Etiket altındaki yardımcı metin; hata varsa gösterilmez. */
  hint?: string;
  /** Hata mesajı; varsa uyarı olarak gösterilir ve kontrol `aria-invalid` olur. */
  error?: string;
  className?: string;
  /** Tek bir input / select / textarea (ADMIN_CONTROL_CLASS ile). id ve aria özellikleri eklenir. */
  children: ReactElement<ControlProps>;
  /** Kontrolden sonra, etiketin dışında gösterilen içerik (ör. görsel önizleme). */
  after?: ReactNode;
}

/**
 * Etiketli form alanı. Etiket `htmlFor` ile kontrole bağlanır (kontrolü sarmaz), ipucu ya da hata
 * `aria-describedby` ile okunur. Önizleme gibi ek içerik `after` ile etiketin dışına konur.
 */
export function AdminField({ label, hint, error, className, children, after }: AdminFieldProps) {
  const generatedId = useId();
  const childProps = isValidElement(children) ? children.props : {};
  const controlId = childProps.id ?? `${generatedId}-control`;
  const messageId = `${generatedId}-message`;
  const describedBy = [childProps['aria-describedby'], error || hint ? messageId : null].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: controlId,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : childProps['aria-invalid'],
      })
    : children;

  return (
    <div className={cn('block', className)}>
      <label htmlFor={controlId} className="mb-2 block text-sm font-semibold text-ink">
        {label}
      </label>
      {control}
      {error ? (
        <p id={messageId} role="alert" className={cn('mt-2 text-sm font-medium', TONE_STYLES.red.text)}>
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-2 text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {after}
    </div>
  );
}
