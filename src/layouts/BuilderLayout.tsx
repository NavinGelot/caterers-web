import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { TopBar } from '@/components/TopBar'
import { cn } from '@/lib/cn'

export function BuilderLayout() {
  const { t } = useTranslation()
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      'whitespace-nowrap px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
      isActive
        ? 'border-maroon-700 text-maroon-700'
        : 'border-transparent text-brown-800/70 hover:text-maroon-700',
    )

  return (
    <div className="min-h-full flex flex-col">
      <TopBar area="builder" />
      <nav className="border-b border-gold-500/30 bg-cream-25">
        <div className="mx-auto flex max-w-screen-2xl gap-1 overflow-x-auto px-2 sm:gap-2 sm:px-4">
          <NavLink to="/app/orders" end className={tab}>
            {t('builder.nav.orders')}
          </NavLink>
          <NavLink to="/app/orders/new" className={tab}>
            + {t('builder.nav.newOrder')}
          </NavLink>
        </div>
      </nav>
      <main className="mx-auto w-full min-w-0 max-w-screen-2xl flex-1 px-3 py-5 pb-24 sm:px-4 md:py-6 lg:pb-6">
        <Outlet />
      </main>
    </div>
  )
}
