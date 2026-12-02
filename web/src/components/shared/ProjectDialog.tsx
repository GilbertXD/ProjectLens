import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiFailure } from '@/api/ApiFeedback'
import { ApiError } from '@/api/client'
import { useSaveProject } from '@/api/queries'
import { useI18n } from '@/i18n/I18nProvider'
import type { Project } from '@/types/domain'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'

export function ProjectDialog({ project, onDismiss, onSaved }: {
  project?: Project
  onDismiss: () => void
  onSaved: (id: string) => void
}) {
  const { messages } = useI18n()
  const t = messages.projectsPage.dialog
  const save = useSaveProject(project)
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const slug = String(form.get('slug')).trim()
    const name = String(form.get('name')).trim()
    if (!name) return setError(t.nameRequired)
    setError('')
    save.mutate({
      slug, name, description: String(form.get('description')).trim(),
      status: form.get('status') === 'archived' ? 'archived' : 'active',
    }, { onSuccess: (saved) => onSaved(saved.id) })
  }

  return <Dialog open title={project ? t.editTitle : t.createTitle} onDismiss={() => { if (!save.isPending) onDismiss() }}>
    <form className="dialog-form" onSubmit={submit}>
      <Input label={t.name} name="name" defaultValue={project?.name} required autoFocus />
      <Input label={t.slug} name="slug" defaultValue={project?.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*"
        title={t.slugTitle} />
      <Textarea label={t.description} name="description" defaultValue={project?.description} />
      <Select label={t.status} name="status" defaultValue={project?.status ?? 'active'}>
        <option value="active">{t.active}</option><option value="archived">{t.archived}</option>
      </Select>
      {error && <p role="alert" className="field-error">{error}</p>}
      {save.error && <ApiFailure error={save.error}
        hint={save.error instanceof ApiError && save.error.status === 409 ? t.slugConflictHint : undefined} />}
      <div className="dialog__actions">
        <Button variant="secondary" disabled={save.isPending} onClick={onDismiss}>{messages.common.cancel}</Button>
        <Button type="submit" disabled={save.isPending}>{project ? t.saveProject : t.createProject}</Button>
      </div>
    </form>
  </Dialog>
}
