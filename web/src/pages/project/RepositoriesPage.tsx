import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeading } from '@/components/shared/SectionRule'
import { repositoryPath } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Textarea } from '@/components/ui/Textarea'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { ApiError } from '@/api/client'
import { useAssociateRepository, useRepositories } from '@/api/queries'
import { RepositorySyncAction } from '@/api/RepositorySyncAction'
import { Pagination } from '@/components/ui/Pagination'
import { useI18n } from '@/i18n/I18nProvider'
import type { RepositoryRole, RepositorySourceType } from '@/types/domain'
import { useProject } from './workspace'

function AssociateDialog({ projectId, onDismiss }: { projectId: string; onDismiss: () => void }) {
  const { messages } = useI18n()
  const t = messages.repositoriesPage
  const td = t.dialog
  const associate = useAssociateRepository(projectId)
  const [sourceType, setSourceType] = useState<RepositorySourceType>('local_git')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const owner = String(form.get('owner')).trim()
    const repo = String(form.get('repository')).trim()
    const localPath = String(form.get('source') ?? '').trim()
    if (sourceType === 'local_git' && !localPath.startsWith('/')) return setError(td.invalidLocalPath)
    if (sourceType === 'github' && (!/^[\w-]+$/.test(owner) || !/^[\w.-]+$/.test(repo))) {
      return setError(td.invalidGithub)
    }
    const name = String(form.get('name')).trim() || undefined
    const source = sourceType === 'github' ? 'https://github.com/' + owner + '/' + repo : localPath
    setError('')
    associate.mutate({ name, source, source_type: sourceType,
      description: String(form.get('description')).trim(), role: form.get('role') === 'primary' ? 'primary' : 'reference',
    }, { onSuccess: onDismiss })
  }

  return <Dialog open title={td.title} onDismiss={() => { if (!associate.isPending) onDismiss() }}>
    <form className="dialog-form" onSubmit={submit}>
      <Select label={td.sourceType} disabled={associate.isPending} value={sourceType} onChange={(event) => {
        setSourceType(event.target.value === 'github' ? 'github' : 'local_git')
        setError('')
        associate.reset()
      }}>
        <option value="local_git">{t.localGit}</option><option value="github">{t.github}</option>
      </Select>
      {sourceType === 'local_git' ? <Input label={td.localGitPath} name="source" required placeholder="/work/repository" />
        : <><Input label={td.githubOwner} name="owner" required /><Input label={td.githubRepository} name="repository" required /></>}
      <Select label={td.role} name="role"><option value="primary">{t.primary}</option><option value="reference">{t.reference}</option></Select>
      <Input label={td.displayName} name="name" />
      <Textarea label={td.description} name="description" />
      {error && <p role="alert" className="field-error">{error}</p>}
      {associate.error && <ApiFailure error={associate.error}
        hint={associate.error instanceof ApiError ? td.hints[associate.error.status] : undefined} />}
      <div className="dialog__actions">
        <Button variant="secondary" disabled={associate.isPending} onClick={onDismiss}>{messages.common.cancel}</Button><Button type="submit" disabled={associate.isPending}>{td.submit}</Button>
      </div>
    </form>
  </Dialog>
}

export function RepositoriesPage() {
  const project = useProject()
  const { messages, formatDate } = useI18n()
  const t = messages.repositoriesPage
  const [role, setRole] = useState<RepositoryRole | ''>('')
  const [source, setSource] = useState<RepositorySourceType | ''>('')
  const [offset, setOffset] = useState(0)
  const [associating, setAssociating] = useState(false)
  const query = useRepositories(project.id, { role: role || undefined, source_type: source || undefined, limit: 10, offset })
  const page = query.data

  return <>
    <PageHeading title={t.title} description={t.description}
      actions={<Button onClick={() => setAssociating(true)}>{t.associate}</Button>} />
    <div className="filters">
      <Select label={t.roleFilter} value={role} onChange={(event) => { setRole(event.target.value as RepositoryRole | ''); setOffset(0) }}>
        <option value="">{t.allRoles}</option><option value="primary">{t.primary}</option><option value="reference">{t.reference}</option>
      </Select>
      <Select label={t.sourceTypeFilter} value={source} onChange={(event) => { setSource(event.target.value as RepositorySourceType | ''); setOffset(0) }}>
        <option value="">{t.allSourceTypes}</option><option value="local_git">{t.localGit}</option><option value="github">{t.github}</option>
      </Select>
    </div>
    <ApiContent query={query} loading={t.loading}>
      <DataTable label={t.tableLabel} columns={t.columns}
        empty={t.empty}
        rows={(page?.items ?? []).map((repo) => ({ key: repo.id, cells: [
          <div className="stacked-cell">
            <Link className="text-link" to={repositoryPath(project.id, repo.id)}>{repo.name}</Link>
            <span className="muted">{repo.description}</span>
          </div>, <StatusBadge status={repo.source_type} />, <StatusBadge status={repo.role} />, formatDate(repo.last_synced_at),
          <RepositorySyncAction repo={repo} kind="files" label={t.syncFiles} />,
        ] }))} />
      {page && <Pagination total={page.total} limit={page.limit} offset={page.offset} onOffsetChange={setOffset} />}
    </ApiContent>
    {associating && <AssociateDialog projectId={project.id} onDismiss={() => setAssociating(false)} />}
  </>
}
