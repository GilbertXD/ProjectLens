import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { documentMaxBytes } from '@/api/endpoints'
import { useCreateDocument, useDocuments, useRepositories } from '@/api/queries'
import { PageHeading } from '@/components/shared/SectionRule'
import { documentPath } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useI18n } from '@/i18n/I18nProvider'
import type { Repository } from '@/types/domain'
import { DocumentTable } from './DocumentTable'
import { useProject } from './workspace'

function CreateDocument({ projectId, repositories, defaultOwner, onDismiss }: {
  projectId: string; repositories: Repository[]; defaultOwner: string; onDismiss: () => void
}) {
  const { messages, formatNumber } = useI18n()
  const t = messages.documentsPage.dialog
  const create = useCreateDocument(projectId)
  const navigate = useNavigate()
  const [content, setContent] = useState('')
  const [titleError, setTitleError] = useState('')
  const sizeId = useId()
  const bytes = new TextEncoder().encode(content).length
  const tooLarge = bytes > documentMaxBytes

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending || tooLarge) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title')).trim()
    if (!title) return setTitleError(t.titleRequired)
    const repository_id = String(form.get('owner') ?? '') || undefined
    try {
      const document = await create.mutateAsync({ title, content, repository_id })
      void navigate(documentPath(projectId, document.id))
    } catch {
      // The mutation error is displayed in the dialog with the draft still in place.
    }
  }

  return <Dialog open title={t.title} onDismiss={() => { if (!create.isPending) onDismiss() }}>
    <form className="dialog-form" onSubmit={(event) => { void submit(event) }}>
      <Input label={t.titleLabel} name="title" required autoFocus error={titleError} disabled={create.isPending}
        onChange={() => setTitleError('')} />
      <Select label={t.ownerLabel} name="owner" defaultValue={defaultOwner} disabled={create.isPending}>
        <option value="">{t.projectLevel}</option>
        {repositories.map((repo) => <option key={repo.id} value={repo.id}>{repo.name}</option>)}
      </Select>
      <div>
        <Textarea label={t.markdownLabel} name="content" value={content} disabled={create.isPending}
          aria-describedby={sizeId} error={tooLarge ? t.tooLarge : undefined}
          onChange={(event) => setContent(event.target.value)} />
        <p className="muted" id={sizeId}>{t.bytesCounter(formatNumber(bytes), formatNumber(documentMaxBytes))}</p>
      </div>
      {create.error && <ApiFailure error={create.error} />}
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onDismiss} disabled={create.isPending}>{messages.common.cancel}</Button>
        <Button type="submit" disabled={create.isPending || tooLarge}>{create.isPending ? t.creating : t.submit}</Button>
      </div>
    </form>
  </Dialog>
}

export function DocumentsPage() {
  const project = useProject()
  const { messages } = useI18n()
  const t = messages.documentsPage
  const [filter, setFilter] = useState('all')
  const [offset, setOffset] = useState(0)
  const [creating, setCreating] = useState(false)
  const repositoryQuery = useRepositories(project.id, { limit: 100 }, true)
  const repositories = repositoryQuery.data?.items ?? []
  const repositoryId = ['all', 'project', 'repository'].includes(filter) ? undefined : filter
  const scope = filter === 'all' ? undefined : filter === 'project' ? 'project' : 'repository'
  const documents = useDocuments(project.id, { scope, repository_id: repositoryId, limit: 20, offset })

  return <>
    <PageHeading title={t.title} description={t.description}
      actions={<Button onClick={() => setCreating(true)}>{t.createDocument}</Button>} />
    <div className="filters">
      <Select label={t.scopeFilter} value={filter} onChange={(event) => {
        setFilter(event.target.value)
        setOffset(0)
      }}>
        <option value="all">{t.all}</option><option value="project">{t.project}</option><option value="repository">{t.repository}</option>
        {repositoryId && !repositories.some(({ id }) => id === repositoryId) && <option value={repositoryId}>{repositoryId}</option>}
        {repositories.map((repo) => <option key={repo.id} value={repo.id}>{repo.name}</option>)}
      </Select>
    </div>
    {repositoryQuery.error && <ApiFailure error={repositoryQuery.error} hint={t.repositoriesUnavailableHint}
      retry={() => { void repositoryQuery.refetch() }} />}
    <ApiContent query={documents} loading={t.loading}>
      {documents.data && <>
        <DocumentTable documents={documents.data.items} repositories={repositories} />
        <Pagination total={documents.data.total} limit={documents.data.limit} offset={documents.data.offset} onOffsetChange={setOffset} />
      </>}
    </ApiContent>
    {creating && <CreateDocument projectId={project.id} repositories={repositories} defaultOwner={repositoryId ?? ''}
      onDismiss={() => setCreating(false)} />}
  </>
}
