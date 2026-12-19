import { Minus, Square, X, Layers, Sun, Moon } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

export function TitleBar() {
  const { theme, toggleTheme } = useTheme()
  const minimize = () => window.electronAPI?.window.minimize()
  const maximize = () => window.electronAPI?.window.maximize()
  const close = () => window.electronAPI?.window.close()

  return (
    <div
      className="drag-region flex items-center justify-between h-10 px-4 border-b flex-shrink-0 select-none z-50"
      style={{
        backgroundColor: 'var(--bg-deep)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="no-drag flex items-center gap-2">
        <Layers size={16} strokeWidth={1.5} className="text-blue-500" />
        <span className="text-xs font-semibold tracking-tight text-white">StorageFlow</span>
        <span className="text-[11px] font-mono tabular text-gray-500">2.0</span>
      </div>

      <div className="no-drag flex items-center gap-1">
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 hover:text-white"
        >
          {theme === 'dark' ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
        </button>

        <div className="w-[1px] h-3.5 bg-gray-400/20 mx-1" />

        <button
          onClick={minimize}
          title="Minimize"
          className="w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 hover:text-white"
        >
          <Minus size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={maximize}
          title="Maximize"
          className="w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 hover:text-white"
        >
          <Square size={12} strokeWidth={1.5} />
        </button>
        <button
          onClick={close}
          title="Close"
          className="w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-red-600 text-gray-400 hover:text-white"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
