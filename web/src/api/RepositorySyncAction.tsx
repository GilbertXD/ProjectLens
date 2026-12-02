import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useI18n } from '@/i18n/I18nProvider'
import type { Repository, SyncPolicy } from '@/types/domain'
import { ApiFailure } from './ApiFeedback'
import { ApiError } from './client'
import { isActiveJob, useEnqueueSync } from './queries'
import { useJobPoller } from './useJobPoller'

export function useRepositorySync(repo: Repository, kind: SyncPolicy['kind']) {
  const { messages } = useI18n()
  const { mutation, receipt, refreshOnSettled } = useEnqueueSync(repo.project_id, repo.id, kind)
  const job = useJobPoller(receipt?.job_id, refreshOnSettled)
  const status = job.data?.status ?? receipt?.status
  return {
    start: () => mutation.mutate(),
    busy: mutation.isPending || Boolean(status && isActiveJob({ status }) && !job.error),
    feedback: <>
      {mutation.error && <ApiFailure error={mutation.error}
        hint={mutation.error instanceof ApiError && mutation.error.status === 409
          ? messages.syncAction.conflictHint : undefined} />}
      {job.error && <ApiFailure error={job.error} retry={() => { void job.refetch() }} />}
      {receipt && status && <div className="metadata snapshot-job" aria-live="polite">
        <span>{receipt.reused ? messages.syncAction.reusedActiveJob : messages.syncAction.jobQueued}</span>
        <StatusBadge status={status} />
        <Link className="text-link" to={'/jobs?job=' + encodeURIComponent(receipt.job_id)}>
          {kind === 'files' ? (isActiveJob({ status }) ? messages.syncAction.publicationJob : messages.syncAction.latestFileSyncJob) : messages.syncAction.viewJob}
        </Link>
        {job.data?.last_error && <span>{job.data.last_error}</span>}
      </div>}
    </>,
  }
}

export function RepositorySyncAction({ repo, kind, label }: { repo: Repository; kind: SyncPolicy['kind']; label: string }) {
  const sync = useRepositorySync(repo, kind)
  return <div>
    <Button variant="secondary" size="sm" disabled={sync.busy} onClick={sync.start}>{label}</Button>
    {sync.feedback}
  </div>
}
