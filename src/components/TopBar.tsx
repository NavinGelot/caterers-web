import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/features/auth/AuthContext'
import { BrandMark } from './BrandMark'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Button } from './ui/Button'

/**
 * Shared top bar. `area` decides the switch button:
 *  - in Menu Builder -> "Admin" button
 *  - in Admin        -> "Back to Menu Builder" button + gold ADMIN strip
 */
export function TopBar({ area }: { area: 'builder' | 'admin' }) {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = area === 'admin'

  return (
    <header className="sticky top-0 z-20">
      <div className="bg-maroon-900">
        <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between gap-4 px-4">
          <Link to={isAdmin ? '/admin' : '/app/orders'} className="flex items-center gap-3">
            <BrandMark light />
            {isAdmin && (
              <span className="rounded bg-gold-500 px-2 py-0.5 text-xs font-bold tracking-wider text-maroon-900">
                {t('area.admin').toUpperCase()}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher dark />
            {isAdmin ? (
              <Button variant="gold" onClick={() => navigate('/app/orders')}>
                ← {t('area.goBuilder')}
              </Button>
            ) : (
              <Button variant="gold" onClick={() => navigate('/admin')}>
                ⚙ {t('area.goAdmin')}
              </Button>
            )}
            <span className="hidden text-sm text-cream-50/80 md:inline">{user?.name}</span>
            <button
              type="button"
              onClick={logout}
              className="text-sm text-cream-50/80 underline-offset-4 hover:text-cream-50 hover:underline"
            >
              {t('common.logout')}
            </button>
          </div>
        </div>
      </div>
      {/* Gold rule like the PDF; thicker in Admin so the area is obvious */}
      <div className={isAdmin ? 'h-1.5 bg-gold-500' : 'h-0.5 bg-gold-500'} />
    </header>
  )
}
