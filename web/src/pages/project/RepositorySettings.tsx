import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { usePolicies, useRepositorySettings, useSetPolicy } from '@/api/queries'
import { RepositorySyncAction } from '@/api/RepositorySyncAction'
import { KeyValueList } from '@/components/shared/KeyValueList'
import { SectionRule } from '@/components/shared/SectionRule'
import { projectPath } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useI18n } from '@/i18n/I18nProvider'
import type { Repository, SyncPolicy } from '@/types/domain'

function PolicyForm({ repo, kind, policy }: { repo: Repository; kind: SyncPolicy['kind']; policy?: SyncPolicy }) {
  const { locale, messages } = useI18n()
  const t = messages.repositoryDetail.settings
  const label = messages.policies[kind]
  const actionLabel = locale === 'en' && kind !== 'github_activity' ? label.toLowerCase() : label
  const update = useSetPolicy(repo.project_id, repo.id, kind)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    update.mutate({ enabled: form.has('enabled'), interval_seconds: Number(form.get('interval')) })
  }

  return <form className="policy-row" onSubmit={save} onChange={() => { if (!update.isPending) update.reset() }}>
    <strong>{label}</strong>
    <label className="check"><input name="enabled" type="checkbox" defaultChecked={policy?.enabled ?? false}
      disabled={update.isPending} />{t.enablePolicy(actionLabel)}</label>
    <Input name="interval" type="number" label={t.intervalLabel(label)} min={1} max={31536000}
      step={1} defaultValue={policy?.interval_seconds ?? 3600} disabled={update.isPending} required />
    <Button size="sm" variant="secondary" type="submit" disabled={update.isPending}>{t.savePolicy(actionLabel)}</Button>
    {update.isSuccess && <span role="status">{messages.common.saved}</span>}
    {update.error && <ApiFailure error={update.error} />}
  </form>
}

export function RepositorySettings({ repo }: { repo: Repository }) {
  const navigate = useNavigate()
  const { messages, formatDate } = useI18n()
  const t = messages.repositoryDetail.settings
  const policies = usePolicies(repo.project_id, repo.id)
  const { save, refresh, remove } = useRepositorySettings(repo.project_id, repo.id)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const kinds: SyncPolicy['kind'][] = repo.source_type === 'github' ? ['files', 'commits', 'github_activity'] : ['files', 'commits']
  const saving = save.isPending || refresh.isPending
  const apiError = save.error ?? refresh.error

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name) return setError(t.nameRequired)
    setError('')
    setNotice('')
    refresh.reset()
    save.mutate({ name, description: String(form.get('description')).trim(),
      role: form.get('role') === 'primary' ? 'primary' : 'reference',
    }, { onSuccess: () => setNotice(t.savedNotice) })
  }

  return <>
    <SectionRule title={t.associationTitle}>
      <form className="settings-form" onSubmit={submit}>
        <Input label={t.name} name="name" defaultValue={repo.name} required error={error} />
        <Textarea label={t.description} name="description" defaultValue={repo.description} />
        <Select label={t.role} name="role" defaultValue={repo.role}>
          <option value="primary">{t.primary}</option><option value="reference">{t.reference}</option>
        </Select>
        <div className="inline-actions">
          <Button type="submit" disabled={saving}>{t.saveRepository}</Button>
          <Button variant="secondary" disabled={saving} onClick={() => {
            setNotice('')
            save.reset()
            refresh.mutate(undefined, { onSuccess: () => setNotice(t.refreshedNotice) })
          }}>{t.refreshMetadata}</Button>
          {notice && <span role="status">{notice}</span>}
        </div>
        {apiError && <ApiFailure error={apiError} />}
      </form>
      <KeyValueList entries={[
        [t.source, <code>{repo.source}</code>], [t.defaultBranch, <code>{repo.default_branch}</code>],
        [t.metadataUpdated, formatDate(repo.updated_at)],
      ]} />
    </SectionRule>
    <SectionRule title={t.syncPoliciesTitle}>
      <ApiContent query={policies} loading={t.loadingPolicies}>
        {policies.data?.items.length === 0 && <p className="rule-message">
          {t.noPolicies}
        </p>}
        {kinds.map((kind) => <PolicyForm key={kind} repo={repo} kind={kind}
          policy={policies.data?.items.find((policy) => policy.kind === kind)} />)}
      </ApiContent>
    </SectionRule>
    <SectionRule title={t.manualSyncTitle}>
      <div className="inline-actions">
        <RepositorySyncAction repo={repo} kind="commits" label={t.syncCommits} />
        {repo.source_type === 'github' && <RepositorySyncAction repo={repo} kind="github_activity" label={t.syncGithubActivity} />}
      </div>
    </SectionRule>
    <SectionRule title={t.disassociateTitle}>
      <Button variant="danger" disabled={saving} onClick={() => setDeleting(true)}>{t.disassociateAction}</Button>
    </SectionRule>
    <ConfirmDialog open={deleting} title={t.disassociateTitle} description={repo.name}
      impact={<>
        <p>{t.disassociateImpact}</p>
        {remove.error && <ApiFailure error={remove.error} />}
      </>}
      confirmLabel={t.disassociateAction} pending={remove.isPending}
      onCancel={() => { if (!remove.isPending) { setDeleting(false); remove.reset() } }} onConfirm={() => {
        remove.mutate(undefined, { onSuccess: () => { void navigate(projectPath(repo.project_id) + '/repositories') } })
      }} />
  </>
}
