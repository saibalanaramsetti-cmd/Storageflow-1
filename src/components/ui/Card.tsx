import React, { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  onClick?: () => void
  hover?: boolean
  style?: React.CSSProperties
}

export function Card({ children, className = '', onClick, hover = false, style }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`glass-card p-5 ${
        hover ? 'cursor-pointer hover:border-white/15 dark:hover:border-white/15' : ''
      } ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}
