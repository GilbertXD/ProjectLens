import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { useI18n } from '@/i18n/I18nProvider'
import { ApiError } from './client'

export function ApiFailure({ error, hint, retry }: { error: Error; hint?: string; retry?: () => void }) {
  const { messages } = useI18n()
  const apiError = error instanceof ApiError ? error : undefined
  const unauthorized = apiError?.status === 401
  const recovery = hint ?? (apiError?.status === 409 && apiError.code === 'version_conflict'
    ? messages.common.apiFeedback.versionConflict
    : apiError && messages.common.apiFeedback.hints[apiError.status])

  return <ErrorBanner message={recovery ? error.message + ' ' + recovery : error.message}
    code={apiError?.code}
    requestId={apiError?.requestId}
    action={(unauthorized || retry) && <div className="inline-actions">
      {unauthorized && <p>{messages.common.apiFeedback.unauthorizedHint}</p>}
      {retry && <Button variant="secondary" size="sm" onClick={retry}>{messages.common.retry}</Button>}
    </div>} />
}

export function ApiContent({ query, loading, children }: {
  query: { isPending: boolean; data: unknown; error: Error | null; refetch: () => unknown }; loading: string; children: ReactNode
}) {
  if (query.isPending) return <p className="rule-message" role="status">{loading}</p>
  if (query.error) return <>
    <ApiFailure error={query.error} retry={() => { void query.refetch() }} />
    {query.data !== undefined && children}
  </>
  return children
}
