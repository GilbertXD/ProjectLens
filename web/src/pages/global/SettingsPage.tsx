import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiContent, ApiFailure } from '@/api/ApiFeedback'
import { useConnection } from '@/api/ConnectionProvider'
import { parseApiBaseUrl } from '@/api/connection'
import { useDiagnostics } from '@/api/queries'
import { KeyValueList } from '@/components/shared/KeyValueList'
import { PageHeading, SectionRule } from '@/components/shared/SectionRule'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useI18n } from '@/i18n/I18nProvider'
import type { Locale } from '@/i18n/messages'

export function SettingsPage() {
  const { connection, setBaseUrl, setToken } = useConnection()
  const { locale, setLocale, messages, formatDate } = useI18n()
  const t = messages.settingsPage
  const { health, readiness, ping } = useDiagnostics()
  const [base, setBase] = useState(connection.apiBaseUrl)
  const [token, setDraftToken] = useState(connection.getToken)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function applyBase(value: string) {
    const origin = parseApiBaseUrl(value)
    if (origin === undefined) {
      setError(t.invalidBaseUrl)
      return
    }
    setBaseUrl(origin)
    setBase(origin)
    if (origin !== connection.apiBaseUrl) setDraftToken('')
    setError('')
    setNotice(t.connectionSaved)
    ping.reset()
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    applyBase(base)
  }

  function applyToken(value: string) {
    setToken(value)
    setDraftToken(value.trim())
    ping.reset()
    setNotice(value.trim() ? t.tokenSet : t.tokenCleared)
  }

  return <main id="main-content" tabIndex={-1} className="home-container global-page">
    <PageHeading title={t.title} description={t.description} />
    <SectionRule title={t.languageSection}>
      <div className="settings-form">
        <Select label={messages.locale.label} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
          <option value="en">{messages.locale.en}</option>
          <option value="zh-CN">{messages.locale.zhCN}</option>
        </Select>
        <p className="muted">{t.languageDescription}</p>
      </div>
    </SectionRule>
    <SectionRule title={t.apiConnectionSection}>
      <form className="settings-form" onSubmit={save}>
        <Input label={t.apiBaseUrl} value={base} error={error} placeholder={t.apiBaseUrlPlaceholder}
          onChange={(event) => { setBase(event.target.value); setNotice(''); setError('') }} />
        <div className="inline-actions">
          <Button type="submit">{t.saveConnection}</Button>
          <Button variant="secondary" onClick={() => applyBase('')}>{t.resetBaseUrl}</Button>
        </div>
      </form>
      <form className="settings-form" onSubmit={(event) => { event.preventDefault(); applyToken(token) }}>
        <Input label={t.bearerToken} type="password" autoComplete="off" value={token}
          aria-describedby="token-notice" onChange={(event) => { setDraftToken(event.target.value); setNotice(''); ping.reset() }} />
        <p className="muted" id="token-notice">{t.tokenNotice}</p>
        <div className="inline-actions">
          <Button type="submit" variant="secondary">{t.setToken}</Button>
          <Button variant="ghost" onClick={() => applyToken('')}>{t.clearToken}</Button>
          <Button variant="secondary" disabled={ping.isPending} onClick={() => { setNotice(''); ping.mutate() }}>{t.testConnection}</Button>
          {(ping.data || notice) && <span role="status">{ping.data ? t.apiReturned(ping.data.message) : notice}</span>}
        </div>
        {ping.error && <ApiFailure error={ping.error} />}
      </form>
    </SectionRule>
    <div className="split-pane">
      <SectionRule title={t.serviceHealth} actions={<code>/healthz</code>}>
        <ApiContent query={health} loading={t.checkingHealth}>
          {health.data && <KeyValueList entries={[
            [t.fields.status, <StatusBadge status={health.data.status} />], [t.fields.service, health.data.service],
            [t.fields.environment, health.data.env], [t.fields.version, health.data.version], [t.fields.uptime, health.data.uptime],
            [t.fields.checked, formatDate(health.data.timestamp)],
          ]} />}
        </ApiContent>
      </SectionRule>
      <SectionRule title={t.readiness} actions={<code>/readyz</code>}>
        <ApiContent query={readiness} loading={t.checkingReadiness}>
          {readiness.data && <KeyValueList entries={[
            [t.fields.status, <StatusBadge status={readiness.data.status} />],
            [t.fields.postgres, <StatusBadge status={readiness.data.checks.postgres} />],
            [t.fields.redis, <StatusBadge status={readiness.data.checks.redis} />],
          ]} />}
        </ApiContent>
      </SectionRule>
    </div>
    <SectionRule title={t.apiContract}>
      <div className="inline-actions">
        <a className="text-link" href={connection.apiBaseUrl + '/openapi.json'} target="_blank" rel="noreferrer">{t.openApiJson}</a>
        <a className="text-link" href={connection.apiBaseUrl + '/openapi.yaml'} target="_blank" rel="noreferrer">{t.openApiYaml}</a>
      </div>
    </SectionRule>
  </main>
}
