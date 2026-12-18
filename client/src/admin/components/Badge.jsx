import React from 'react'
import { cn } from '@/lib/utils'

const VARIANT_CLASSES = {
  pending:
    'border-amber-300 bg-amber-50/90 text-amber-800',
  accepted:
    'border-emerald-300 bg-emerald-50/90 text-emerald-800',
  info:
    'border-sky-300 bg-sky-50 text-sky-800',
  danger:
    'border-rose-300 bg-rose-50 text-rose-800',
  neutral:
    'border-sky-900/15 bg-[#E1EDF7] text-sky-950',
}

const DOT_CLASSES = {
  pending: 'bg-amber-500',
  accepted: 'bg-emerald-500',
  info: 'bg-sky-700',
  danger: 'bg-rose-500',
  neutral: 'bg-sky-700/60',
}

export default function Badge({ variant = 'neutral', dot = false, children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className,
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[variant] || DOT_CLASSES.neutral)}
        />
      )}
      {children}
    </span>
  )
}
