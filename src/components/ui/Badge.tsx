import React from 'react'

interface BadgeProps {
  children: React.ReactNode
  color?: string
  className?: string
}

export function Badge({ children, color, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono tabular ${
        color ? '' : 'bg-white/5 text-gray-400 border border-white/[0.08]'
      } ${className}`}
      style={
        color
          ? {
              background: `${color}14`,
              color,
              border: `1px solid ${color}28`,
            }
          : undefined
      }
    >
      {children}
    </span>
  )
}
