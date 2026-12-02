import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, NavLink, Outlet, RouterProvider, useMatch } from 'react-router-dom'
import type { RouterProviderProps } from 'react-router-dom'
import { LensMark } from '@/components/brand/LensMark'
import { ConnectionProvider, useConnection } from '@/api/ConnectionProvider'
import { I18nProvider, useI18n } from '@/i18n/I18nProvider'

export function App({ router }: Pick<RouterProviderProps, 'router'>) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <ConnectionProvider>
          <RouterProvider router={router} />
        </ConnectionProvider>
      </I18nProvider>
    </QueryClientProvider>
  )
}

export function ConsoleLayout() {
  const { unauthorized } = useConnection()
  const { locale, setLocale, messages } = useI18n()
  const inWorkspace = useMatch('/projects/:projectId/*')

  return (
    <>
      <a className="skip-link" href="#main-content">{messages.nav.skipToContent}</a>
      <header className="masthead">
        <div className={`masthead__inner ${inWorkspace ? '' : 'home-container'}`.trim()}>
          <Link to="/" className="masthead__brand">
            <LensMark width={32} height={32} />
            <span>ProjectLens</span>
          </Link>
          <div className="masthead__controls">
            <nav className="global-nav" aria-label={messages.nav.global}>
              <NavLink to="/" end className={inWorkspace ? 'within-projects' : undefined}>{messages.nav.projects}</NavLink>
              <NavLink to="/jobs">{messages.nav.jobs}</NavLink>
              <NavLink to="/settings">{messages.nav.settings}</NavLink>
            </nav>
            <div className="locale-switch" role="group" aria-label={messages.locale.label}>
              <button
                type="button"
                className="locale-switch__option"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
              <span className="locale-switch__sep" aria-hidden="true">/</span>
              <button
                type="button"
                className="locale-switch__option"
                aria-pressed={locale === 'zh-CN'}
                onClick={() => setLocale('zh-CN')}
              >
                中文
              </button>
            </div>
          </div>
        </div>
      </header>
      {unauthorized && <div className="connection-warning" role="alert">
        {messages.nav.authRejected} <Link className="text-link" to="/settings">{messages.nav.checkConnectionSettings}</Link>
      </div>}
      <Outlet />
    </>
  )
}
