import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable } from '@/components/shared/DataTable'
import { KeyValueList } from '@/components/shared/KeyValueList'
import { ProjectDialog } from '@/components/shared/ProjectDialog'
import { PageHeading, SectionRule } from '@/components/shared/SectionRule'
import { repositoryPath } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { useArchiveProject, useDocuments, useRecentProjectJobs, useRepositories, useRepositoryPolicies } from '@/api/queries'
import { useI18n } from '@/i18n/I18nProvider'
import { DocumentTable } from './DocumentTable'
import { useProject } from './workspace'

export function OverviewPage() {
  const project = useProject()
  const { messages, formatDate } = useI18n()
  const t = messages.overviewPage
  const [editing, setEditing] = useState(false)
  const archive = useArchiveProject()
  const repositoryQuery = useRepositories(project.id, { limit: 5, offset: 0 })
  const documentQuery = useDocuments(project.id, { limit: 5, offset: 0 })
  const repositories = repositoryQuery.data?.items ?? []
  const policies = useRepositoryPolicies(project.id, repositories)
  const policyRows = policies.flatMap((query, index) =>
    (query.data?.items ?? []).map((policy) => ({ repository: repositories[index], policy })))
  const jobs = useRecentProjectJobs(project.id)
  const policiesLoading = repositoryQuery.isPending || policies.some((query) => query.isPending)
  const jobTypeLabel = (jobType: string) => Object.hasOwn(messages.jobTypes, jobType) ? messages.jobTypes[jobType] : jobType

  return <>
    <PageHeading title={t.title} description={project.description} actions={<div className="inline-actions">
      <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>{t.editProject}</Button>
      <Button variant="ghost" size="sm" disabled={archive.isPending} onClick={() => archive.mutate(project)}>
        {project.status === 'active' ? t.archiveProject : t.restoreProject}
      </Button>
    </div>} />
    {archive.error && <ApiFailure error={archive.error} />}
    <KeyValueList entries={[
      [t.fields.project, project.name], [t.fields.slug, <code>{project.slug}</code>],
      [t.fields.status, <StatusBadge status={project.status} />],
      [t.fields.updated, formatDate(project.updated_at)],
    ]} />
    <SectionRule title={t.associatedRepositories} actions={<Link className="text-link" to="../repositories">{t.viewAll}{repositoryQuery.data && ` (${repositoryQuery.data.total})`}</Link>}>
      <ApiContent query={repositoryQuery} loading={t.loadingRepositories}>
        <DataTable label={t.associatedRepositories} columns={t.repoColumns}
          empty={t.repoEmpty}
          rows={repositories.map((repo) => ({ key: repo.id, cells: [
            <Link className="text-link" to={repositoryPath(project.id, repo.id)}>{repo.name}</Link>,
            <StatusBadge status={repo.source_type} />, <StatusBadge status={repo.role} />, formatDate(repo.last_synced_at),
          ] }))} />
      </ApiContent>
    </SectionRule>
    <SectionRule title={t.recentDocuments} actions={<Link className="text-link" to="../documents">{t.viewAll}{documentQuery.data && ` (${documentQuery.data.total})`}</Link>}>
      <ApiContent query={documentQuery} loading={t.loadingDocuments}>
        <DocumentTable documents={documentQuery.data?.items ?? []} repositories={repositories} />
      </ApiContent>
    </SectionRule>
    <SectionRule title={t.syncPolicies} actions={!policiesLoading && <span className="muted">{t.enabledCount(policyRows.filter(({ policy }) => policy.enabled).length)}</span>}>
      {policiesLoading && <p className="rule-message" role="status">{t.loadingPolicies}</p>}
      {repositoryQuery.error && <ApiFailure error={repositoryQuery.error} retry={() => { void repositoryQuery.refetch() }} />}
      {policies.map((query, index) => query.error && <ApiFailure key={repositories[index].id} error={query.error}
        hint={t.policiesErrorHint(repositories[index].name)} retry={() => { void query.refetch() }} />)}
      {!policiesLoading && !repositoryQuery.error && <DataTable label={t.syncPolicies} columns={t.policyColumns}
        empty={t.policyEmpty}
        rows={policyRows.map(({ repository, policy }) => ({ key: repository.id + policy.kind, cells: [
          <Link className="text-link" to={repositoryPath(project.id, repository.id) + '/settings'}>{repository.name}</Link>,
          messages.policies[policy.kind], policy.enabled ? t.enabled : t.disabled, policy.interval_seconds + 's',
        ] }))} />}
    </SectionRule>
    <SectionRule title={t.recentJobs} actions={<Link className="text-link" to="/jobs">{t.globalJobs}</Link>}>
      <ApiContent query={jobs} loading={t.loadingJobs}>
        <DataTable label={t.recentJobs} columns={t.jobColumns} empty={t.jobEmpty}
          rows={(jobs.data ?? []).map((job) => ({ key: job.id, cells: [
            <Link className="text-link" to={'/jobs?job=' + encodeURIComponent(job.id)}>
              {jobTypeLabel(job.type)}
            </Link>, <StatusBadge status={job.status} />, formatDate(job.updated_at),
          ] }))} />
      </ApiContent>
    </SectionRule>
    {editing && <ProjectDialog project={project} onDismiss={() => setEditing(false)} onSaved={() => setEditing(false)} />}
  </>
}
