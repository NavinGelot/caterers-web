import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/PageHeader'
import { LookupSection } from './LookupSection'

export function CategoriesPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t('admin.nav.categories')} />
      <LookupSection
        kind="categories"
        title={t('lookup.categoriesTitle')}
        singular={t('lookup.category')}
        hint={t('lookup.categoriesHint')}
      />
    </>
  )
}
