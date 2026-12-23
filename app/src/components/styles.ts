// Class strings shared by forms and buttons across screens.

export const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'

// 16px type on phones: an iPhone zooms the whole page in when a smaller field is focused.
export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:text-sm outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-accent-soft'

export const labelClass = 'block text-xs font-medium text-slate-600'

export const primaryButton = `rounded-lg bg-accent-strong px-3.5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 ${focusRing}`

export const quietButton = `rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`
