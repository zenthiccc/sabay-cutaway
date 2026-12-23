import type { ReactNode } from 'react'

/** Centered card used by the screens shown outside the signed-in app. */
export function FullScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <img src="/sabay-icon.svg" alt="" width={44} height={44} className="size-11 rounded-xl" />
        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </div>
  )
}
