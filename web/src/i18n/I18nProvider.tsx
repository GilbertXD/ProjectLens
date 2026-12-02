import { createContext, useContext, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { en, zhCN, type Locale, type Messages } from './messages'

const storageKey = 'projectlens.locale'

const catalogs: Record<Locale, Messages> = {
  en,
  'zh-CN': zhCN,
}

export function parseLocale(value: string | null | undefined): Locale | undefined {
  if (value === 'en' || value === 'zh-CN') return value
  return undefined
}

function readStoredLocale(): Locale {
  try {
    return parseLocale(window.localStorage.getItem(storageKey)) ?? 'en'
  } catch {
    return 'en'
  }
}

export function formatLocalizedDate(value: string | undefined, locale: Locale) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value))
}

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  messages: Messages
  formatDate: (value?: string) => string
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string
}

const defaultContext: I18nContextValue = {
  locale: 'en',
  setLocale: () => {},
  messages: en,
  formatDate: (value) => formatLocalizedDate(value, 'en'),
  formatNumber: (value, options) => value.toLocaleString('en', options),
}

const I18nContext = createContext<I18nContextValue>(defaultContext)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)
  const messages = catalogs[locale]

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dataset.locale = locale
    document.title = messages.meta.title
  }, [locale, messages.meta.title])

  function setLocale(next: Locale) {
    setLocaleState(next)
    try {
      window.localStorage.setItem(storageKey, next)
    } catch {
      // Apply the language for this tab even when storage is unavailable.
    }
  }

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        messages,
        formatDate: (value) => formatLocalizedDate(value, locale),
        formatNumber: (value, options) => value.toLocaleString(locale, options),
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  return useContext(I18nContext)
}
