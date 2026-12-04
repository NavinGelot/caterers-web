import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/PageHeader'
import { LookupSection } from '../lookups/LookupSection'

export function MaterialGroupsPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t('admin.nav.materialGroups')} />
      <LookupSection
        kind="material-groups"
        title={t('inventory.groupsTitle')}
        singular={t('inventory.groupSingular')}
        hint={t('inventory.groupsHint')}
      />
    </>
  )
}
