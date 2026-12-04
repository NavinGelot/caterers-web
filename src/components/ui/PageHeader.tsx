import type { ReactNode } from 'react'

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex sm:mb-6 flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold sm:text-2xl text-maroon-900">{title}</h1>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  )
}
