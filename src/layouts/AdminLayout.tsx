import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { TopBar } from '@/components/TopBar'
import { cn } from '@/lib/cn'

const NAV = [
  { to: '/admin', key: 'admin.nav.home', end: true },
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

export function AdminLayout() {
  const { t } = useTranslation()
  return (
    <div className="theme-admin min-h-full flex flex-col bg-page">
      <TopBar area="admin" />

      {/* Phone / small tablet: horizontally scrollable pills */}
      <nav className="sticky top-[3.75rem] z-20 overflow-x-auto border-b border-surface-border bg-surface md:hidden">
        <div className="flex w-max gap-1.5 px-3 py-2">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-brand text-on-brand font-medium'
                    : 'bg-brand-soft text-brand',
                )
              }
            >
              {t(n.key)}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="mx-auto flex w-full max-w-screen-2xl flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-surface-border bg-surface py-4 md:block">
          <nav className="flex flex-col gap-0.5 px-2">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-brand text-on-brand font-medium'
                      : 'text-label hover:bg-brand-soft',
                  )
                }
              >
                {t(n.key)}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-4 md:px-8 md:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
