import { useTranslation } from 'react-i18next'
import type { OrderStatus } from '@/api/orders'
import { cn } from '@/lib/cn'
import { STATUS_STYLE } from './statusStyle'

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation()
  return (
    <span className={cn('inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', STATUS_STYLE[status])}>
      {t(`status.${status}`)}
    </span>
  )
}
