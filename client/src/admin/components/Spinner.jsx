import React from 'react'
import { cn } from '@/lib/utils'

const SIZE_CLASSES = {
  xs: 'h-3.5 w-3.5 border-[1.5px]',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[2.5px]',
}

export default function Spinner({ size = 'md', label = 'Loading', className }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-flex items-center justify-center', className)}
    >
      <span
        className={cn(
          'animate-spin rounded-full border-sky-200 border-t-sky-800',
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
