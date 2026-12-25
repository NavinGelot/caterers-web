import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/features/auth/AuthContext'
import { cn } from '@/lib/cn'
import { InquiryForm } from './InquiryForm'

const PHONES = [
  { href: 'tel:+919727092100', label: '+91 97270 92100' },
  { href: 'tel:+919898418450', label: '+91 98984 18450' },
]
const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=Deepak+Hotel+Airport+Char+Rasta+Deesa'
const LANGUAGES = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'gu', short: 'ગુ', name: 'ગુજરાતી' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
]
const OCCASIONS = ['weddings', 'parties', 'corporate', 'birthdays']

const button =
  'inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-xl border border-maroon-900 px-6 text-[1.05rem] font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500'
const filled = 'bg-maroon-900 text-white hover:bg-maroon-600'
const outlined = 'text-maroon-900 hover:bg-maroon-50'
const heading = 'text-3xl leading-tight font-bold text-balance sm:text-4xl'

/** The public front page. Light, with the site's maroon and gold only as small accents. */
export function LandingPage() {
  const { t, i18n } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <div className="min-h-full bg-white font-landing text-lg text-ink-900">
      <header className="mx-auto flex max-w-[75rem] items-center gap-1 px-4 py-3 min-[360px]:gap-2 min-[360px]:px-5 sm:gap-5 sm:px-10">
        <div className="flex-1 font-brand text-[0.85rem] leading-tight min-[360px]:text-[0.95rem] font-bold tracking-[0.08em] text-maroon-900 sm:text-[1.35rem]">
          DEEPAK <span className="block sm:inline">CATERERS</span>
        </div>
        <div role="group" aria-label={t('common.language')} className="flex">
          {LANGUAGES.map((l) => {
            const active = i18n.language === l.code
            return (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                aria-label={l.name}
                aria-pressed={active}
                onClick={() => i18n.changeLanguage(l.code)}
                className={cn(
                  'min-h-11 min-w-9 cursor-pointer text-[0.95rem] decoration-2 underline-offset-[6px] focus-visible:outline-3 focus-visible:outline-gold-500 min-[360px]:min-w-11',
                  active ? 'text-maroon-900 underline' : 'text-[#5E5552] hover:text-maroon-900',
                )}
              >
                {l.short}
              </button>
            )
          })}
        </div>
        <Link to={isAuthenticated ? '/app/orders' : '/login'} className={cn(button, filled, 'min-h-11 px-3 min-[360px]:px-4')}>
          {isAuthenticated ? t('landing.openApp') : t('landing.login')}
        </Link>
      </header>

      <main className="mx-auto max-w-[75rem] px-5 sm:px-10">
        <div className="grid auto-rows-[170px] grid-cols-2 grid-rows-[auto_230px] gap-3 lg:grid-cols-4 lg:grid-rows-[repeat(3,250px)] lg:gap-3.5">
          <section className="col-span-2 flex min-h-[21rem] flex-col justify-between gap-7 rounded-2xl bg-[#FBF4EA] p-6 sm:p-10 lg:row-span-2">
            <div className="space-y-3.5">
              <p className="font-semibold text-[#85600F]">{t('app.tagline')}</p>
              <h1 className="text-[2.4rem] leading-[1.08] font-bold tracking-tight text-balance lg:text-[3.5rem]">{t('landing.title')}</h1>
              <p className="text-[#5E5552]">{t('landing.intro')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="#inquiry" className={cn(button, filled)}>
                {t('landing.send')}
              </a>
              <a href={PHONES[0].href} className={cn(button, outlined)}>
                {t('landing.call')}
              </a>
            </div>
          </section>
          <Photo src="flowers" alt={t('landing.photo.flowers')} className="col-span-2 lg:col-span-1 lg:row-span-2" />
          <Photo src="puri" alt={t('landing.dish.puri')} caption />
          <Photo src="laddu" alt={t('landing.dish.laddu')} caption className="lg:col-start-4" />
          <Photo src="salad" alt={t('landing.dish.salad')} caption />
          <Photo src="lapsi" alt={t('landing.dish.lapsi')} caption />
          <Photo src="hall" alt={t('landing.photo.hall')} className="col-span-2" />
        </div>

        <section className="space-y-5 pt-12 sm:pt-20">
          <h2 className={heading}>{t('landing.cater')}</h2>
          <ul className="flex flex-wrap gap-3">
            {OCCASIONS.map((o) => (
              <li key={o} className="flex-auto rounded-xl border-[1.5px] border-[#DDD3CB] px-5 py-3.5 text-center font-semibold">
                {t(`landing.occasions.${o}`)}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid items-center gap-6 pt-12 sm:pt-20 md:grid-cols-2 md:gap-12">
          <div className="space-y-3">
            <h2 className={heading}>{t('landing.taste')}</h2>
            <p className="max-w-[30em] text-[#5E5552]">{t('landing.tasteText')}</p>
          </div>
          <img
            src="/landing/bowls.webp"
            alt={t('landing.photo.bowls')}
            loading="lazy"
            className="aspect-video w-full rounded-2xl object-cover"
          />
        </section>
      </main>

      <footer className="mx-auto grid max-w-[75rem] items-center gap-9 px-5 pt-14 pb-12 sm:px-10 sm:pt-24 sm:pb-16 md:grid-cols-2 md:gap-14">
        <div id="inquiry" className="scroll-mt-4 rounded-2xl bg-[#FBF4EA] p-6 sm:p-10">
          <InquiryForm />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#85600F]">{t('landing.orCall')}</h2>
          {PHONES.map((p) => (
            <a
              key={p.href}
              href={p.href}
              className="block text-4xl leading-[1.35] font-bold tracking-tight whitespace-nowrap text-maroon-900 hover:text-maroon-700 lg:text-[3.4rem]"
            >
              {p.label}
            </a>
          ))}
          <p className="mt-4 mb-5">
            {t('landing.address1')}
            <br />
            {t('landing.address2')}
          </p>
          <a href={MAP_URL} target="_blank" rel="noreferrer" className={cn(button, outlined)}>
            {t('landing.directions')}
          </a>
        </div>
      </footer>
    </div>
  )
}

function Photo({ src, alt, caption, className }: { src: string; alt: string; caption?: boolean; className?: string }) {
  return (
    <figure className={cn('relative overflow-hidden rounded-2xl', className)}>
      <img src={`/landing/${src}.webp`} alt={caption ? '' : alt} className="absolute inset-0 h-full w-full object-cover" />
      {caption && (
        <figcaption className="absolute bottom-2.5 left-2.5 rounded-lg bg-white px-3 py-1 text-base font-semibold">{alt}</figcaption>
      )}
    </figure>
  )
}
