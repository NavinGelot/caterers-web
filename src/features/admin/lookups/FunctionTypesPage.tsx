import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/PageHeader'
import { LookupSection } from './LookupSection'

/** Function types (Meal, Reception, Mameru…) and times of day (Morning…Night) on one page. */
export function FunctionTypesPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t('admin.nav.functionTypes')} />
      <div className="grid gap-8 xl:grid-cols-2">
        <LookupSection
          kind="function-types"
          title={t('lookup.functionTypesTitle')}
          singular={t('lookup.functionType')}
          hint={t('lookup.functionTypesHint')}
        />
        <LookupSection
          kind="times-of-day"
          title={t('lookup.timesTitle')}
          singular={t('lookup.time')}
          hint={t('lookup.timesHint')}
        />
      </div>
    </>
  )
}
