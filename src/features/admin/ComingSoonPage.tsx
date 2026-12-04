import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'

export function ComingSoonPage({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(titleKey)} />
      <Card>
        <p className="font-medium text-brand-strong">{t('common.comingSoon')}</p>
        <p className="mt-1 text-sm text-muted">{t('common.comingSoonText')}</p>
      </Card>
    </>
  )
}
