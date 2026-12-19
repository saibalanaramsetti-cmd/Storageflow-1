import React, { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

interface ButtonProps {
  children: ReactNode
  onClick?: (e: React.MouseEvent) => void
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  className?: string
  icon?: ReactNode
  title?: string
}

const variants = {
  primary:
    'bg-[#171717] text-white hover:bg-[#262626] dark:bg-[#ededed] dark:text-[#141415] dark:hover:bg-white font-medium',
  secondary:
    'text-gray-800 dark:text-[#ededed] bg-black/5 dark:bg-[#232325] hover:bg-black/10 dark:hover:bg-[#2c2c2f] border border-black/10 dark:border-white/[0.08]',
  danger: 'text-white bg-[#dc2626] hover:bg-[#b91c1c] dark:bg-[#e5484d] dark:hover:bg-[#dc2626]',
  ghost:
    'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5',
}

const sizes = {
  sm: 'h-8 px-3 text-xs rounded-lg',
  md: 'h-9 px-4 text-sm rounded-lg',
  lg: 'h-11 px-5 text-sm rounded-lg',
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  className = '',
  icon,
  title,
}: ButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      title={title}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${
        disabled || loading ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
      } ${className}`}
    >
      {loading ? <Loader2 size={15} strokeWidth={1.5} className="animate-spin" /> : icon}
      {children}
    </button>
  )
}
