import { primaryButton } from './styles'

export function Loading({ what }: { what: string }) {
  return (
    <p role="status" className="py-10 text-center text-sm text-slate-500">
      Loading {what}…
    </p>
  )
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <p className="text-sm text-red-800">
        Couldn't load {what}. Check your connection and try again.
      </p>
      <button type="button" onClick={onRetry} className={`mt-4 ${primaryButton}`}>
        Try again
      </button>
    </div>
  )
}
