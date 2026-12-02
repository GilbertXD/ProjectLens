import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/I18nProvider'

type ErrorBannerProps = {
  message: string
  code?: string
  requestId?: string
  action?: ReactNode
}

export function ErrorBanner({ message, code, requestId, action }: ErrorBannerProps) {
  const { messages } = useI18n()
  return (
    <div className="error-banner">
      <div role="alert">
        <p>{message}</p>
        {(code || requestId) && (
          <dl className="error-banner__details">
            {code && <div><dt>{messages.common.errorBanner.errorCode}</dt><dd><code>{code}</code></dd></div>}
            {requestId && <div><dt>{messages.common.errorBanner.requestId}</dt><dd><code>{requestId}</code></dd></div>}
          </dl>
        )}
      </div>
      {action}
    </div>
  )
}
