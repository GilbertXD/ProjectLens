import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LensMark } from '@/components/brand/LensMark'
import { DataTable } from '@/components/shared/DataTable'
import { ProjectDialog } from '@/components/shared/ProjectDialog'
import { projectPath } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { useArchiveProject, useDeleteProject, useProjects } from '@/api/queries'
import { useI18n } from '@/i18n/I18nProvider'
import type { Project, ProjectStatus } from '@/types/domain'

const limit = 8

export function ProjectsPage() {
  const navigate = useNavigate()
  const { messages, formatDate } = useI18n()
  const t = messages.projectsPage
  const [filter, setFilter] = useState<ProjectStatus | ''>('')
  const [pageOffset, setOffset] = useState(0)
  const [editor, setEditor] = useState<Project | 'create'>()
  const [deleting, setDeleting] = useState<Project>()
  const query = useProjects({ status: filter || undefined, limit, offset: pageOffset })
  const archive = useArchiveProject()
  const remove = useDeleteProject()
  const page = query.data

  useEffect(() => {
    if (page && page.offset > 0 && page.offset >= page.total) {
      setOffset(Math.max(0, Math.ceil(page.total / page.limit) - 1) * page.limit)
    }
  }, [page])

  return (
    <main id="main-content" tabIndex={-1} className="home-container global-home">
      <header className="home-heading">
        <div><h1>{t.title}</h1><p>{t.tagline}</p></div>
        <LensMark className="home-heading__mark" />
      </header>
      <div className="list-toolbar">
        <Select label={t.statusFilter} value={filter} onChange={(event) => { setFilter(event.target.value as ProjectStatus | ''); setOffset(0) }}>
          <option value="">{t.all}</option><option value="active">{t.active}</option><option value="archived">{t.archived}</option>
        </Select>
        <Button onClick={() => setEditor('create')}>{t.createProject}</Button>
      </div>
      {archive.error && <ApiFailure error={archive.error} />}
      <ApiContent query={query} loading={t.loading}>
        <DataTable label={t.tableLabel} columns={t.columns}
          empty={t.empty}
          rows={page?.items.map((project) => ({
            key: project.id,
            cells: [
              <div className="stacked-cell"><strong>{project.name}</strong><code className={project.slug.length > 24 ? 'slug--long' : undefined}>{project.slug}</code></div>,
              project.description || messages.common.dash, <StatusBadge status={project.status} />,
              <time dateTime={project.updated_at}>{formatDate(project.updated_at)}</time>,
              <div className="inline-actions">
                <Link className="text-link" to={projectPath(project.id)} aria-label={t.openAria(project.name)}>{t.open}</Link>
                <Button size="sm" variant="ghost" onClick={() => setEditor(project)}>{t.edit}</Button>
                <Button size="sm" variant="ghost" disabled={archive.isPending} onClick={() => archive.mutate(project)}>
                  {project.status === 'active' ? t.archive : t.restore}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(project)}>{t.delete}</Button>
              </div>,
            ],
          })) ?? []}
        />
        {page && <Pagination total={page.total} limit={page.limit} offset={page.offset} onOffsetChange={setOffset} />}
      </ApiContent>
      {editor && <ProjectDialog project={editor === 'create' ? undefined : editor} onDismiss={() => setEditor(undefined)}
        onSaved={(id) => { setEditor(undefined); if (editor === 'create') void navigate(projectPath(id)) }} />}
      <ConfirmDialog open={Boolean(deleting)} title={t.deleteTitle} description={deleting?.name}
        impact={<>
          <p>{t.deleteImpact}</p>
          {remove.error && <ApiFailure error={remove.error} />}
        </>}
        confirmLabel={t.deleteConfirm} pending={remove.isPending} onCancel={() => { if (!remove.isPending) { setDeleting(undefined); remove.reset() } }} onConfirm={() => {
          if (deleting) remove.mutate(deleting.id, { onSuccess: () => setDeleting(undefined) })
        }} />
    </main>
  )
}
