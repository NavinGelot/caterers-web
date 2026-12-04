import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/features/auth/AuthContext'
import { ChangePasswordDialog } from '@/features/auth/ChangePasswordDialog'
import { BrandMark } from './BrandMark'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Button } from './ui/Button'

/**
 * Shared top bar. `area` decides the switch button:
 *  - in Menu Builder -> "Admin" button
 *  - in Admin        -> "Back to Menu Builder" button + gold ADMIN badge/strip
 * On phones: brand + switch icon + ☰ menu (language, user, logout).
 */
export function TopBar({ area }: { area: 'builder' | 'admin' }) {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // The menu remembers the page it was opened on, so it is closed on any other page
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === location.pathname
  const [passwordOpen, setPasswordOpen] = useState(false)
  const isAdmin = area === 'admin'

  const switchArea = () => navigate(isAdmin ? '/app/orders' : '/admin')

  return (
    <header className="sticky top-0 z-30">
      <div className="bg-brand">
        <div className="mx-auto flex h-14 max-w-screen-2xl items-center justify-between gap-2 px-3 md:h-16 md:px-4">
          <Link
            to={isAdmin ? '/admin' : '/app/orders'}
            className="flex min-w-0 items-center gap-2 md:gap-3"
          >
            <BrandMark
              light
              badge={
                isAdmin && (
                  <span className="rounded bg-gold-500 px-1.5 text-[0.6rem] font-bold leading-4 tracking-wider text-brand sm:hidden">
                    {t('area.admin').toUpperCase()}
                  </span>
                )
              }
            />
            {isAdmin && (
              <span className="hidden shrink-0 rounded bg-gold-500 px-2 py-0.5 text-xs font-bold tracking-wider text-brand sm:inline">
                {t('area.admin').toUpperCase()}
              </span>
            )}
          </Link>

          {/* Desktop / tablet */}
          <div className="hidden items-center gap-3 md:flex">
            <LanguageSwitcher dark />
            <Button variant="gold" onClick={switchArea}>
              {isAdmin ? `← ${t('area.goBuilder')}` : `⚙ ${t('area.goAdmin')}`}
            </Button>
            <button
              type="button"
              onClick={() => setPasswordOpen(true)}
              title={t('account.changePassword')}
              className="hidden text-sm text-on-brand/80 underline-offset-4 hover:text-on-brand hover:underline lg:inline"
            >
              🔑 {user?.name}
            </button>
            <button
              type="button"
              onClick={logout}
              className="text-sm text-on-brand/80 underline-offset-4 hover:text-on-brand hover:underline"
            >
              {t('common.logout')}
            </button>
          </div>

          {/* Phone */}
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <Button
              variant="gold"
              className="px-2.5 py-1.5 text-xs"
              onClick={switchArea}
              aria-label={isAdmin ? t('area.goBuilder') : t('area.goAdmin')}
            >
              {isAdmin ? `← ${t('area.builder')}` : `⚙ ${t('area.goAdmin')}`}
            </Button>
            <button
              type="button"
              data-testid="menu-toggle"
              onClick={() => setMenuOpenOn(menuOpen ? null : location.pathname)}
              aria-expanded={menuOpen}
              aria-label={t('common.menu')}
              className="grid h-9 w-9 place-items-center rounded-lg text-xl text-on-brand hover:bg-white/10"
            >
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {/* Phone dropdown */}
        {menuOpen && (
          <div className="space-y-3 border-t border-white/10 px-3 py-3 md:hidden">
            <LanguageSwitcher dark />
            <button
              type="button"
              onClick={() => {
                setMenuOpenOn(null)
                setPasswordOpen(true)
              }}
              className="block w-full rounded-lg px-1 py-1.5 text-left text-sm text-on-brand/90 hover:bg-white/10"
            >
              🔑 {t('account.changePassword')}
            </button>
            <div className="flex items-center justify-between text-sm text-on-brand/90">
              <span>{user?.name}</span>
              <button type="button" onClick={logout} className="rounded-lg px-3 py-1.5 underline">
                {t('common.logout')}
              </button>
            </div>
          </div>
        )}
      </div>
      {/* Gold rule like the PDF; thicker in Admin so the area is obvious */}
      <div className={isAdmin ? 'h-1 bg-gold-500' : 'h-0.5 bg-gold-500'} />
      {passwordOpen && <ChangePasswordDialog onClose={() => setPasswordOpen(false)} />}
    </header>
  )
}
