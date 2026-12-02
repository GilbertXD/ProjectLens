import { Link } from 'react-router-dom'
import { DataTable } from '@/components/shared/DataTable'
import { documentPath } from '@/components/shared/format'
import { useI18n } from '@/i18n/I18nProvider'
import type { DocumentSummary, Repository } from '@/types/domain'

export function DocumentOriginTag({ document }: { document: DocumentSummary }) {
  const { messages } = useI18n()
  return document.scope === 'project' && document.origin
    ? <span className="provenance">{messages.documentsPage.originPrefix} {document.origin.repository_name}</span>
    : null
}

export function DocumentTable({ documents, repositories }: { documents: DocumentSummary[]; repositories: Repository[] }) {
  const { messages, formatDate } = useI18n()
  const t = messages.documentsPage
  const names = new Map(repositories.map((repo) => [repo.id, repo.name]))
  return <DataTable label={t.tableLabel} columns={t.columns}
    empty={t.tableEmpty}
    rows={documents.map((doc) => ({ key: doc.id, cells: [
      <Link className="text-link" to={documentPath(doc.project_id, doc.id)}>{doc.title}</Link>,
      doc.scope === 'repository' ? `${t.repository} / ${names.get(doc.repository_id ?? '') ?? t.unknownRepository}` : t.project,
      doc.scope === 'project' && doc.origin ? <DocumentOriginTag document={doc} /> : messages.common.dash, 'v' + doc.version, formatDate(doc.updated_at),
    ] }))} />
}
