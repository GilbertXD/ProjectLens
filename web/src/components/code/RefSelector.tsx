import { useState } from 'react'
import { ApiContent } from '@/api/ApiFeedback'
import { useRepositoryRefs } from '@/api/queries'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { useI18n } from '@/i18n/I18nProvider'
import type { GitRef } from '@/types/domain'

const limit = 50

export function RefSelector({ projectId, repoId, value = '', placeholder, onSelect }: {
  projectId: string
  repoId: string
  value?: string
  placeholder?: string
  onSelect: (ref?: GitRef) => void
}) {
  const { messages } = useI18n()
  const t = messages.repositoryDetail.refSelector
  const [offset, setOffset] = useState(0)
  const refs = useRepositoryRefs(projectId, repoId, { limit, offset })
  const page = refs.data
  const items = page?.items ?? []
  return <div className="ref-selector">
    <Select label={t.label} value={value} onChange={(event) => onSelect(items.find((item) => item.ref === event.target.value))}>
      <option value="">{placeholder ?? t.defaultPlaceholder}</option>
      {value && !items.some((item) => item.ref === value) && <option value={value}>{value}</option>}
      {items.map((item) => <option key={item.ref} value={item.ref}>{item.name} ({item.type})</option>)}
    </Select>
    <ApiContent query={refs} loading={t.loading}>
      {page && page.total > page.limit && <Pagination limit={page.limit} offset={page.offset} total={page.total} onOffsetChange={setOffset} />}
    </ApiContent>
  </div>
}
