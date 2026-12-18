import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportClientError } from '../services/errorReporter'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected error',
    }
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    void reportClientError(error, 'react')
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const issueTitle = encodeURIComponent(`Bug report: ${this.state.errorMessage.slice(0, 80)}`)
    const issueBody = encodeURIComponent(
      `An unexpected UI error occurred.\n\nError: ${this.state.errorMessage.slice(0, 200)}\nRoute: ${window.location.pathname}\n\n(No financial data included.)`,
    )
    const issueUrl = `https://github.com/Saufy00/zakat-calculator-my/issues/new?title=${issueTitle}&body=${issueBody}`

    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6 text-[#14201A]">
        <div className="max-w-md w-full rounded-2xl border border-[#E3E0D6] bg-white p-6 shadow-xs space-y-4">
          <h1 className="font-display text-2xl text-[#0B4F3A]">
            Ralat tidak dijangka / Unexpected error
          </h1>
          <p className="text-sm text-[#55635C] leading-relaxed">
            Maaf, aplikasi menghadapi ralat teknikal. Tiada data kewangan anda dihantar keluar. Sila muat semula halaman.
          </p>
          <p className="text-xs text-[#55635C]">
            Sorry, the app encountered a technical error. No financial data was sent. Please reload the page.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#0B4F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#093F2E]"
            >
              Muat Semula / Reload
            </button>
            <a
              href={issueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#14201A] hover:bg-[#EEECE4]"
            >
              Laporkan Ralat / Report Issue
            </a>
          </div>
        </div>
      </div>
    )
  }
}
