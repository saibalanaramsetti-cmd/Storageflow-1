import { Outlet } from 'react-router-dom'
import { TitleBar } from '../components/layout/TitleBar'
import { Sidebar } from '../components/layout/Sidebar'
import { useTheme } from '../hooks/useTheme'

export function AppLayout() {
  const { theme } = useTheme()

  return (
    <div
      className={`flex flex-col h-screen w-screen overflow-hidden ${theme}`}
      style={{
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <TitleBar />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 overflow-hidden relative flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
