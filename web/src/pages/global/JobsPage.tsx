import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable } from '@/components/shared/DataTable'
import { KeyValueList } from '@/components/shared/KeyValueList'
import { PageHeading, SectionRule } from '@/components/shared/SectionRule'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { isActiveJob, jobTypes, useCancelJob, useJobs } from '@/api/queries'
import { useJobPoller } from '@/api/useJobPoller'
import { useI18n } from '@/i18n/I18nProvider'
import type { Messages } from '@/i18n/messages'
import type { Job, JobStatus } from '@/types/domain'

const limit = 10

function duration(job: Job, time: number, t: Messages['jobsPage']) {
  if (!job.started_at) return '—'
  const end = job.finished_at ? Date.parse(job.finished_at) : time
  const seconds = Math.max(0, Math.floor((end - Date.parse(job.started_at)) / 1000))
  if (seconds < 60) return t.durationSeconds(seconds)
  if (seconds < 3600) return t.durationMinutes(Math.floor(seconds / 60), seconds % 60)
  return t.durationHours(Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60))
}

export function JobsPage() {
  const { messages, formatDate } = useI18n()
  const t = messages.jobsPage
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<JobStatus | ''>('')
  const [type, setType] = useState('')
  const [pageOffset, setOffset] = useState(0)
  const [time, setTime] = useState(Date.now)
  const query = useJobs({ status: status || undefined, type: type || undefined, limit, offset: pageOffset })
  const page = query.data
  const jobId = params.get('job') ?? undefined
  const detail = useJobPoller(jobId)
  const selected = detail.data
  const cancel = useCancelJob()
  const hasRunning = selected?.status === 'running' || page?.items.some((job) => job.status === 'running')
  const jobTypeLabel = (jobType: string) => Object.hasOwn(messages.jobTypes, jobType) ? messages.jobTypes[jobType] : jobType

  useEffect(() => {
    if (!hasRunning) return
    const timer = window.setInterval(() => setTime(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [hasRunning])

  return <main id="main-content" tabIndex={-1} className="home-container global-page">
    <PageHeading title={t.title} description={t.description} />
    <div className="filters">
      <Select label={t.statusFilter} value={status} onChange={(event) => { setStatus(event.target.value as JobStatus | ''); setOffset(0) }}>
        <option value="">{t.allStatuses}</option>
        <option value="pending">{messages.status.pending}</option><option value="running">{messages.status.running}</option>
        <option value="succeeded">{messages.status.succeeded}</option><option value="failed">{messages.status.failed}</option><option value="cancelled">{messages.status.cancelled}</option>
      </Select>
      <Select label={t.typeFilter} value={type} onChange={(event) => { setType(event.target.value); setOffset(0) }}>
        <option value="">{t.allTypes}</option>
        {Object.keys(jobTypes).map((value) => <option key={value} value={value}>{jobTypeLabel(value)}</option>)}
      </Select>
    </div>
    <ApiContent query={query} loading={t.loading}>
      <DataTable label={t.tableLabel} columns={t.columns}
        empty={t.empty}
        rows={(page?.items ?? []).map((job) => ({ key: job.id, cells: [
          <button className="text-link" aria-pressed={jobId === job.id}
            onClick={() => setParams(jobId === job.id ? {} : { job: job.id })}>
            {jobTypeLabel(job.type)} <code>{job.id.slice(0, 8)}</code>
          </button>, <span aria-live="polite"><StatusBadge status={job.status} /></span>,
          job.attempt + ' / ' + job.max_attempts, duration(job, time, t), formatDate(job.updated_at),
        ] }))} />
      {page && <Pagination total={page.total} limit={page.limit} offset={page.offset} onOffsetChange={setOffset} />}
    </ApiContent>
    {jobId && <SectionRule title={t.detailsTitle} actions={
      <div className="inline-actions">
        {selected && isActiveJob(selected) && <Button size="sm" variant="danger"
          disabled={cancel.isPending || Boolean(selected.cancel_requested_at)}
          onClick={() => cancel.mutate(selected.id)}>{t.cancelJob}</Button>}
        <Button size="sm" variant="secondary" onClick={() => setParams({})}>{messages.common.closeDetails}</Button>
      </div>
    }>
      {cancel.error && cancel.variables === jobId && <ApiFailure error={cancel.error} />}
      <ApiContent query={detail} loading={t.loadingDetails}>
        {selected && <KeyValueList entries={[
          [t.fields.jobId, <code>{selected.id}</code>], [t.fields.status, <StatusBadge status={selected.status} />],
          [t.fields.attempts, selected.attempt + ' / ' + selected.max_attempts],
          [t.fields.updated, formatDate(selected.updated_at)], [t.fields.cancellationRequested, formatDate(selected.cancel_requested_at)],
          [t.fields.created, formatDate(selected.created_at)], [t.fields.scheduled, formatDate(selected.run_at)],
          [t.fields.started, formatDate(selected.started_at)], [t.fields.finished, formatDate(selected.finished_at)],
          [t.fields.payload, <pre>{JSON.stringify(selected.payload, null, 2)}</pre>],
          [t.fields.result, selected.result == null ? messages.common.dash : <pre>{JSON.stringify(selected.result, null, 2)}</pre>],
          [t.fields.errorMessage, selected.last_error ?? messages.common.dash], [t.fields.errorCode, <code>{selected.last_error_code ?? messages.common.dash}</code>],
        ]} />}
      </ApiContent>
    </SectionRule>}
  </main>
}
