import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  FolderOpen,
  PieChart,
  Wifi,
  Clock,
  Heart,
  Trash2,
  Settings,
  HardDrive,
  Smartphone,
  Tablet,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { DriveInfo } from '../../types'
import { useTheme } from '../../hooks/useTheme'
import { useScan } from '../../context/ScanContext'

const primaryNav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'File Explorer', icon: FolderOpen, to: '/explorer/' + encodeURIComponent('C:\\') },
  { label: 'Storage Analyzer', icon: PieChart, to: '/analyzer' },
  { label: 'Wireless Transfer', icon: Wifi, to: '/transfer' },
]

const libraryNav = [
  { label: 'Recent Files', icon: Clock, to: '/recent' },
  { label: 'Favorites', icon: Heart, to: '/favorites' },
  { label: 'Trash', icon: Trash2, to: '/trash' },
]

export function Sidebar() {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const [drives, setDrives] = useState<DriveInfo[]>([])
  const [portableDevices, setPortableDevices] = useState<any[]>([])

  const loadStorage = () => {
    window.electronAPI?.fs.getDrives().then((res) => {
      if (res?.success && res.data) setDrives(res.data)
    })
    window.electronAPI?.fs.getConnectedDevices().then((res) => {
      if (res?.success && res.data) setPortableDevices(res.data)
    })
  }

  useEffect(() => {
    loadStorage()
    const onFocus = () => loadStorage()
    window.addEventListener('focus', onFocus)
    const interval = setInterval(loadStorage, 12000)
    return () => {
      window.removeEventListener('focus', onFocus)
      clearInterval(interval)
    }
  }, [])

  return (
    <aside
      className="w-60 flex-shrink-0 flex flex-col h-full border-r select-none"
      style={{
        backgroundColor: 'var(--bg-deep)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {/* Main Section */}
        <div>
          <p className="text-xs font-medium px-3 mb-2 text-gray-500">
            Navigation
          </p>
          <div className="space-y-0.5">
            {primaryNav.map((item) => (
              <SidebarItem key={item.to} {...item} />
            ))}
          </div>
        </div>

        {/* Library Section */}
        <div className="mt-6">
          <p className="text-xs font-medium px-3 mb-2 text-gray-500">
            Library
          </p>
          <div className="space-y-0.5">
            {libraryNav.map((item) => (
              <SidebarItem key={item.to} {...item} />
            ))}
          </div>
        </div>

        {/* Mounted Drives */}
        {drives.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-medium px-3 mb-2 text-gray-500">
              Drives
            </p>
            <div className="space-y-0.5">
              {drives.map((d) => {
                const labelText =
                  d.label && d.label.includes(d.letter)
                    ? d.label
                    : `${d.label || 'Local Disk'} (${d.letter})`
                return (
                  <NavLink
                    key={d.letter}
                    to={`/explorer/${encodeURIComponent(d.letter + '\\')}`}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors duration-150 ${
                        isActive
                          ? 'bg-black/10 dark:bg-[#232325] text-white font-medium'
                          : 'text-gray-400 hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                      }`
                    }
                  >
                    <span className="w-5 flex items-center justify-center flex-shrink-0">
                      <HardDrive size={16} strokeWidth={1.5} />
                    </span>
                    <span className="truncate flex-1">{labelText}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        )}

        {/* Connected Mobile & Portable Devices */}
        {portableDevices.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between px-3 mb-2">
              <p className="text-xs font-medium text-gray-500">Devices</p>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Device connected" />
            </div>
            <div className="space-y-0.5">
              {portableDevices.map((dev) => {
                const Icon = dev.type === 'tablet' ? Tablet : Smartphone
                const devRoute = `/explorer/${encodeURIComponent(`portable://${dev.name}`)}`
                const isSelected = location.pathname.includes(encodeURIComponent(dev.name))
                return (
                  <div
                    key={dev.id || dev.name}
                    className={`flex items-center justify-between h-9 px-3 rounded-lg text-sm transition-colors duration-150 group ${
                      isSelected
                        ? 'bg-black/10 dark:bg-[#232325] text-white font-medium'
                        : 'text-gray-400 hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <NavLink
                      to={devRoute}
                      state={{ fromDashboard: true, initialPath: `portable://${dev.name}`, deviceName: dev.name }}
                      className="flex items-center gap-2.5 flex-1 min-w-0"
                    >
                      <span className="w-5 flex items-center justify-center flex-shrink-0">
                        <Icon size={16} strokeWidth={1.5} />
                      </span>
                      <span className="truncate flex-1">{dev.name}</span>
                    </NavLink>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        window.electronAPI?.fs.openDeviceInExplorer(dev.name)
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-opacity duration-150"
                      title="Open in Windows Explorer"
                    >
                      <ExternalLink size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Settings & Theme at Bottom */}
      <div
        className="p-3 border-t space-y-1"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <SidebarItem label="Settings" icon={Settings} to="/settings" />
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors duration-150 hover:bg-black/5 dark:hover:bg-white/5 text-gray-400 hover:text-white"
        >
          <span className="w-5 flex items-center justify-center flex-shrink-0">
            {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
          </span>
          <span className="truncate flex-1 text-left">
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </span>
          <span className="text-xs font-mono text-gray-500">
            {theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>
      </div>
    </aside>
  )
}

function SidebarItem({
  label,
  icon: Icon,
  to,
}: {
  label: string
  icon: any
  to: string
}) {
  const location = useLocation()
  const { isScanning } = useScan()
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to + '/'))
  const isAnalyzerScanning = to === '/analyzer' && isScanning

  return (
    <NavLink
      to={to}
      className={`flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors duration-150 ${
        isActive
          ? 'bg-black/10 dark:bg-[#232325] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          : 'text-gray-400 hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
      }`}
    >
      <span
        className={`w-5 flex items-center justify-center flex-shrink-0 ${
          isActive ? 'text-blue-500' : ''
        }`}
      >
        <Icon size={16} strokeWidth={1.5} />
      </span>
      <span className="truncate flex-1">{label}</span>
      {isAnalyzerScanning && (
        <span
          className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"
          title="Analyzing in background"
        />
      )}
    </NavLink>
  )
}
