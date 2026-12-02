import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/I18nProvider'

export function DataTable({ columns, rows, label, empty }: {
  columns: string[]
  rows: { key: string; cells: ReactNode[] }[]
  label: string
  empty?: string
}) {
  const { messages } = useI18n()
  if (!rows.length) return <p className="rule-message">{empty ?? messages.common.noEntries}</p>
  return (
    <div className="table-scroll">
      <table className="data-table" aria-label={label}>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map(({ key, cells }) => (
          <tr key={key}>{cells.map((cell, index) => <td key={columns[index]}>{cell}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  )
}
