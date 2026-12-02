import { useI18n } from '@/i18n/I18nProvider'

type Tone = 'neutral' | 'healthy' | 'error' | 'warning'

const statusTones: Record<string, Tone> = {
  pending: 'neutral',
  running: 'warning',
  succeeded: 'healthy',
  failed: 'error',
  cancelled: 'neutral',
  active: 'neutral',
  archived: 'neutral',
  staging: 'warning',
  superseded: 'neutral',
  ok: 'healthy',
  unavailable: 'error',
  degraded: 'warning',
  disabled: 'neutral',
  conflict: 'warning',
  primary: 'neutral',
  reference: 'neutral',
  local_git: 'neutral',
  github: 'neutral',
  Binary: 'neutral',
  Complete: 'neutral',
  Partial: 'neutral',
  'Window limit reached': 'neutral',
  Open: 'neutral',
  Closed: 'neutral',
  Document: 'neutral',
  Repository: 'neutral',
  Project: 'neutral',
}

export function StatusBadge({ status }: { status: string }) {
  const { messages } = useI18n()
  const tone = Object.hasOwn(statusTones, status) ? statusTones[status] : 'neutral'
  const label = Object.hasOwn(messages.status, status) ? messages.status[status] : status

  return <span className={`status-badge status-badge--${tone}`}>{label}</span>
}
