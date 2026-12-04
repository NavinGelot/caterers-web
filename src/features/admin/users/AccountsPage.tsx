import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import { useDeleteUser, useSetDeleteLock, useUsers, type User } from '@/api/users'
import { apiErrorMessage } from '@/lib/apiError'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import { UserFormDialog } from './UserFormDialog'

type Dialog =
  | { kind: 'add' }
  | { kind: 'edit'; user: User }
  | { kind: 'reset'; user: User }
  | { kind: 'delete'; user: User }
  | null

/**
 * Accounts – every user can manage users (no roles).
 * Rules (enforced by the API too): you can't delete yourself, and a protected user
 * can't be deleted until someone switches protection off.
 */
export function AccountsPage() {
  const { t } = useTranslation()
  const { data: users, isLoading, isError, refetch } = useUsers()
  const setLock = useSetDeleteLock()
  const del = useDeleteUser()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const noticeTimer = useRef<number | undefined>(undefined)

  const showNotice = (message: string) => {
    setError(null)
    setNotice(message)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4000)
  }

  const closeDialog = () => {
    del.reset()
    setDialog(null)
  }

  const savedAndClose = (message: string) => {
    setDialog(null)
    showNotice(message)
  }

  const toggleLock = async (user: User, locked: boolean) => {
    try {
      await setLock.mutateAsync({ id: user.id, deleteLocked: locked })
      showNotice(t(locked ? 'users.nowProtected' : 'users.nowUnprotected', { name: user.name }))
    } catch (e) {
      setError(apiErrorMessage(e, t))
    }
  }

  const confirmDelete = async (user: User) => {
    try {
      await del.mutateAsync(user.id)
      savedAndClose(t('users.deleted', { name: user.name }))
    } catch {
      // shown inside the dialog via del.error
    }
  }

  /** Why Delete is disabled, or null when it is allowed. */
  const deleteBlockedReason = (u: User) =>
    u.me ? t('users.cantDeleteSelf') : u.deleteLocked ? t('users.cantDeleteProtected') : null

  return (
    <>
      <PageHeader
        title={t('users.title')}
        actions={<Button onClick={() => setDialog({ kind: 'add' })}>+ {t('users.add')}</Button>}
      />
      <p className="-mt-2 mb-4 text-sm text-muted">{t('users.hint')}</p>

      <div aria-live="polite">
        {notice && (
          <div className="mb-4 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">
            ✓ {notice}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}

      {users && (
        <>
          {/* Desktop / tablet: table */}
          <Card className="hidden overflow-hidden p-0 md:block">
            <table className="w-full text-sm">
              <thead className="bg-brand-soft text-left text-label">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">{t('users.name')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('users.username')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('users.mobile')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('users.protected')}</th>
                  <th className="px-4 py-2.5 text-right font-semibold">{t('users.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const blocked = deleteBlockedReason(u)
                  return (
                    <tr key={u.id} className="border-t border-surface-border">
                      <td className="px-4 py-3">
                        <span className="font-medium text-ink-900">{u.name}</span>
                        {u.me && <YouBadge />}
                      </td>
                      <td className="px-4 py-3 text-label">{u.username}</td>
                      <td className="px-4 py-3 text-label">{u.mobile ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={u.deleteLocked}
                            onChange={(v) => toggleLock(u, v)}
                            label={t('users.protectToggle', { name: u.name })}
                            disabled={setLock.isPending}
                          />
                          <span className="text-xs text-muted">{u.deleteLocked ? '🔒' : ''}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', user: u })}>
                            {t('common.edit')}
                          </Button>
                          <Button variant="ghost" onClick={() => setDialog({ kind: 'reset', user: u })}>
                            {t('users.resetPassword')}
                          </Button>
                          <DeleteButton
                            blockedReason={blocked}
                            onClick={() => setDialog({ kind: 'delete', user: u })}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          {/* Phone: cards */}
          <div className="space-y-3 md:hidden">
            {users.map((u) => {
              const blocked = deleteBlockedReason(u)
              return (
                <Card key={u.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-900">
                        {u.name}
                        {u.me && <YouBadge />}
                      </div>
                      <div className="truncate text-sm text-label">
                        {u.username}
                        {u.mobile && ` · ${u.mobile}`}
                      </div>
                    </div>
                    <label className="flex shrink-0 items-center gap-2 text-xs text-muted">
                      {u.deleteLocked ? '🔒' : ''} {t('users.protected')}
                      <Switch
                        checked={u.deleteLocked}
                        onChange={(v) => toggleLock(u, v)}
                        label={t('users.protectToggle', { name: u.name })}
                        disabled={setLock.isPending}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setDialog({ kind: 'edit', user: u })}>
                      {t('common.edit')}
                    </Button>
                    <Button variant="secondary" onClick={() => setDialog({ kind: 'reset', user: u })}>
                      {t('users.resetPassword')}
                    </Button>
                    <DeleteButton
                      blockedReason={blocked}
                      onClick={() => setDialog({ kind: 'delete', user: u })}
                    />
                  </div>
                  {blocked && <p className="text-xs text-muted">{blocked}</p>}
                </Card>
              )
            })}
          </div>
        </>
      )}

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <UserFormDialog
          user={dialog.kind === 'edit' ? dialog.user : null}
          onClose={closeDialog}
          onSaved={savedAndClose}
        />
      )}
      {dialog?.kind === 'reset' && (
        <ResetPasswordDialog user={dialog.user} onClose={closeDialog} onSaved={savedAndClose} />
      )}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title={t('users.deleteTitle')}
        message={dialog?.kind === 'delete' ? t('users.deleteConfirm', { name: dialog.user.name }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() => dialog?.kind === 'delete' && confirmDelete(dialog.user)}
        onClose={closeDialog}
      />
    </>
  )
}

function YouBadge() {
  const { t } = useTranslation()
  return (
    <span className="ml-2 rounded bg-gold-100 px-1.5 py-0.5 text-[0.7rem] font-semibold text-gold-500">
      {t('users.you')}
    </span>
  )
}

function DeleteButton({ blockedReason, onClick }: { blockedReason: string | null; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <Button
      variant="dangerGhost"
      disabled={blockedReason !== null}
      title={blockedReason ?? undefined}
      onClick={onClick}
    >
      {t('common.delete')}
    </Button>
  )
}
