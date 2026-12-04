import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'

const TILES = [
  { to: '/admin/categories', key: 'admin.nav.categories' },
  { to: '/admin/items', key: 'admin.nav.items' },
  { to: '/admin/function-types', key: 'admin.nav.functionTypes' },
  { to: '/admin/templates', key: 'admin.nav.templates' },
  { to: '/admin/products', key: 'admin.nav.products' },
  { to: '/admin/material-groups', key: 'admin.nav.materialGroups' },
  { to: '/admin/suppliers', key: 'admin.nav.suppliers' },
  { to: '/admin/constant-pages', key: 'admin.nav.constantPages' },
  { to: '/admin/accounts', key: 'admin.nav.accounts' },
]

export function AdminHomePage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t('admin.title')} />
      <p className="mb-6 text-muted">{t('admin.welcome')}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile) => (
          <Link key={tile.to} to={tile.to}>
            <Card className="transition hover:border-brand/50 hover:shadow-md">
              <div className="text-brand-strong font-semibold">➜ {t(tile.key)}</div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  )
}
