import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'

export function OrdersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        title={t('builder.orders.title')}
        actions={
          <Button onClick={() => navigate('/app/orders/new')}>+ {t('builder.orders.create')}</Button>
        }
      />
      <Card className="py-12 text-center">
        <p className="text-brown-800/80">{t('builder.orders.empty')}</p>
      </Card>
    </>
  )
}
