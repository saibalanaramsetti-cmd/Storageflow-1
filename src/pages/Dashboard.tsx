import { useState, useEffect, useCallback } from 'react'
import {
  HardDrive,
  RefreshCw,
  ChevronRight,
  Folder,
  Smartphone,
  Tablet,
  ExternalLink,
  Image,
  FileText,
  Music,
  Video,
  Download,
  PieChart,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { FileThumbnail } from '../components/explorer/FileThumbnail'
import {
  formatBytes,
  formatRelativeDate,
  getFileTypeCategory,
} from '../utils/formatters'
import type { DriveInfo, FileItem, TransferDevice } from '../types'

export function Dashboard() {
  const navigate = useNavigate()
  const [drives, setDrives] = useState<DriveInfo[]>([])
  const [portableDevices, setPortableDevices] = useState<any[]>([])
  const [recentFiles, setRecentFiles] = useState<FileItem[]>([])
  const [fileTypeStats, setFileTypeStats] = useState<Record<string, number>>({})
  const [connectedDevices, setConnectedDevices] = useState<TransferDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [quickPaths, setQuickPaths] = useState<Record<string, string>>({})

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [drivesSettled, sysSettled, transferSettled, devSettled] = await Promise.allSettled([
        window.electronAPI?.fs.getDrives(),
        window.electronAPI?.system.getInfo(),
        window.electronAPI?.transfer.getStatus(),
        window.electronAPI?.fs.getConnectedDevices(),
      ])

      if (drivesSettled.status === 'fulfilled' && drivesSettled.value?.success && drivesSettled.value.data) {
        setDrives(drivesSettled.value.data)
      }
      if (devSettled.status === 'fulfilled' && devSettled.value?.success && devSettled.value.data) {
        setPortableDevices(devSettled.value.data)
      }
      if (transferSettled.status === 'fulfilled' && transferSettled.value?.success && transferSettled.value.data) {
        setConnectedDevices(transferSettled.value.data.connectedDevices || [])
      }

      const sysResult = sysSettled.status === 'fulfilled' ? sysSettled.value : null
      if (sysResult?.success && sysResult.data?.quickPaths) {
        setQuickPaths(sysResult.data.quickPaths)
      }

      const foldersToScan = [
        sysResult?.data?.quickPaths?.desktop,
        sysResult?.data?.quickPaths?.downloads,
        sysResult?.data?.quickPaths?.documents,
        sysResult?.data?.quickPaths?.videos,
        sysResult?.data?.quickPaths?.music,
        sysResult?.data?.quickPaths?.pictures,
      ].filter(Boolean) as string[]

      const foundFiles: FileItem[] = []
      const typeCounts: Record<string, number> = {}

      const scanResults = await Promise.allSettled(
        foldersToScan.map((dir) => window.electronAPI?.fs.readDir(dir))
      )

      for (const res of scanResults) {
        if (res.status === 'fulfilled' && res.value?.success && res.value.data) {
          for (const item of res.value.data) {
            if (item.type === 'file') {
              foundFiles.push(item)
              const cat = getFileTypeCategory(item.extension)
              typeCounts[cat] = (typeCounts[cat] || 0) + 1
            }
          }
        }
      }

      foundFiles.sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime())
      setRecentFiles(foundFiles.slice(0, 8))
      setFileTypeStats(typeCounts)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const totalStorage = drives.reduce((acc, d) => acc + (d.total || 0), 0)
  const usedStorage = drives.reduce((acc, d) => acc + (d.used || 0), 0)
  const freeStorage = drives.reduce((acc, d) => acc + (d.free || 0), 0)
  const percentUsed = totalStorage > 0 ? (usedStorage / totalStorage) * 100 : 0

  const quickAccess = [
    { label: 'Desktop', icon: Folder, path: quickPaths.desktop },
    { label: 'Downloads', icon: Download, path: quickPaths.downloads },
    { label: 'Documents', icon: FileText, path: 'category:documents' },
    { label: 'Pictures', icon: Image, path: 'category:images' },
    { label: 'Music', icon: Music, path: 'category:music' },
    { label: 'Videos', icon: Video, path: 'category:videos' },
  ]

  const totalFilesFound = Object.values(fileTypeStats).reduce((a, b) => a + b, 0)

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-white">
            Dashboard
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Local drives, connected devices, and recent activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
            icon={<RefreshCw size={14} strokeWidth={1.5} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/transfer')}
            icon={<Smartphone size={14} strokeWidth={1.5} />}
          >
            Wireless connect
          </Button>
        </div>
      </div>

      {/* Storage Capacity Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <span className="text-xs text-gray-400">Total capacity</span>
          <p className="text-2xl font-medium text-white mt-2 tabular">
            {formatBytes(totalStorage)}
          </p>
          <p className="text-xs text-gray-500 mt-1 tabular">
            Across {drives.length} {drives.length === 1 ? 'drive' : 'drives'}
          </p>
        </div>

        <div
          onClick={() => navigate('/explorer', { state: { fromDashboard: true } })}
          className="glass-card p-5 cursor-pointer hover:border-white/15"
          title="Open File Explorer"
        >
          <span className="text-xs text-gray-400">Space used</span>
          <p className="text-2xl font-medium text-white mt-2 tabular">
            {formatBytes(usedStorage)}
          </p>
          <p className="text-xs text-gray-500 mt-1 tabular">
            {percentUsed.toFixed(1)}% of total capacity
          </p>
        </div>

        <div
          onClick={() => navigate('/analyzer')}
          className="glass-card p-5 cursor-pointer hover:border-white/15"
          title="Inspect space in Storage Analyzer"
        >
          <span className="text-xs text-gray-400">Available free</span>
          <p className="text-2xl font-medium text-white mt-2 tabular">
            {formatBytes(freeStorage)}
          </p>
          <p className="text-xs text-emerald-500 mt-1 tabular">
            {(100 - percentUsed).toFixed(1)}% available
          </p>
        </div>

        <div
          onClick={() => navigate('/transfer')}
          className="glass-card p-5 cursor-pointer hover:border-white/15"
          title="Open Wireless Transfer"
        >
          <span className="text-xs text-gray-400">Wireless devices</span>
          <p className="text-2xl font-medium text-white mt-2 tabular">
            {connectedDevices.length}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {connectedDevices.length > 0 ? 'Phone connected' : 'Ready to pair via QR'}
          </p>
        </div>
      </div>

      {/* Drives & Connected Devices */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-gray-300">
            Drives and connected devices
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/analyzer')}
            icon={<PieChart size={14} strokeWidth={1.5} />}
          >
            Analyze space
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {drives.map((d) => {
            const drivePercent = d.total > 0 ? (d.used / d.total) * 100 : 0
            const color =
              drivePercent > 90 ? '#e5484d' : drivePercent > 75 ? '#f59e0b' : '#3b82f6'

            return (
              <div
                key={d.letter}
                onClick={() => navigate(`/explorer/${encodeURIComponent(d.letter + '\\')}`)}
                className="glass-card p-5 hover:border-white/15 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <HardDrive size={18} strokeWidth={1.5} className="text-gray-400" />
                    <div>
                      <h4 className="text-sm font-medium text-white">
                        {d.label && d.label.includes(d.letter) ? d.label : `${d.label || 'Disk'} (${d.letter})`}
                      </h4>
                      <span className="text-xs text-gray-500 font-mono">{d.fileSystem}</span>
                    </div>
                  </div>
                  <Badge color={color}>{drivePercent.toFixed(0)}%</Badge>
                </div>

                <ProgressBar value={drivePercent} color={color} height={5} />

                <div className="flex items-center justify-between mt-3 text-xs text-gray-400 tabular">
                  <span>Used {formatBytes(d.used)}</span>
                  <span className="text-gray-300">Free {formatBytes(d.free)}</span>
                </div>
              </div>
            )
          })}

          {portableDevices.map((dev) => {
            const Icon = dev.type === 'tablet' ? Tablet : Smartphone
            return (
              <div
                key={dev.id || dev.name}
                onClick={() =>
                  navigate(`/explorer/${encodeURIComponent(`portable://${dev.name}`)}`, {
                    state: { fromDashboard: true, initialPath: `portable://${dev.name}`, deviceName: dev.name },
                  })
                }
                className="glass-card p-5 hover:border-white/15 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Icon size={18} strokeWidth={1.5} className="text-gray-400" />
                    <div>
                      <h4 className="text-sm font-medium text-white">{dev.name}</h4>
                      <span className="text-xs text-gray-500">
                        {dev.type === 'tablet' ? 'Tablet' : 'Smartphone'}
                      </span>
                    </div>
                  </div>
                  <Badge>{dev.status || 'Connected'}</Badge>
                </div>

                <div className="flex items-center justify-between mt-5 text-xs text-gray-400">
                  <span className="flex items-center gap-1.5 text-emerald-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    USB storage ready
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      window.electronAPI?.fs.openDeviceInExplorer(dev.name)
                    }}
                    className="text-xs text-gray-300 hover:text-white flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                    title="Open in Windows Explorer"
                  >
                    Explorer <ExternalLink size={12} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Quick Access */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium text-gray-300">
          Quick access
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {quickAccess.map((qa) => {
            const Icon = qa.icon
            return (
              <button
                key={qa.label}
                disabled={!qa.path}
                onClick={() =>
                  qa.path &&
                  navigate(`/explorer/${encodeURIComponent(qa.path)}`, {
                    state: { fromDashboard: true, initialPath: qa.path },
                  })
                }
                className="glass-card p-3.5 flex items-center gap-2.5 hover:bg-white/5 hover:border-white/15 transition-colors duration-150 disabled:opacity-40 text-left"
              >
                <Icon size={16} strokeWidth={1.5} className="text-gray-400 flex-shrink-0" />
                <span className="text-xs font-medium text-gray-200 truncate">{qa.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Two-column layout: Recent Files & File Types */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-white">Recent files</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/recent')}
              icon={<ChevronRight size={14} strokeWidth={1.5} />}
            >
              View all
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-400 text-sm">
              <RefreshCw size={16} strokeWidth={1.5} className="animate-spin mr-2" /> Scanning recent files
            </div>
          ) : recentFiles.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              No recent files found in primary folders.
            </div>
          ) : (
            <div className="space-y-1">
              {recentFiles.map((file) => (
                <div
                  key={file.path}
                  onClick={() => window.electronAPI?.shell.openFile(file.path)}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors duration-150"
                >
                  <FileThumbnail item={file} viewMode="list" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-200 truncate">{file.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{file.path}</p>
                  </div>
                  <div className="text-right flex-shrink-0 tabular">
                    <span className="text-xs text-gray-300 block">{formatBytes(file.size)}</span>
                    <span className="text-[11px] text-gray-500">{formatRelativeDate(file.modified)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-white">File types</h3>
            <span className="text-xs text-gray-500 font-mono tabular">
              {totalFilesFound} files
            </span>
          </div>

          {totalFilesFound === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              Run Storage Analyzer to view breakdown.
            </div>
          ) : (
            <div className="space-y-3.5">
              {Object.entries(fileTypeStats)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count], idx) => {
                  const pct = (count / totalFilesFound) * 100
                  const barColor = idx === 0 ? '#3b82f6' : '#52525b'
                  const categoryMap: Record<string, string> = {
                    Videos: 'category:videos',
                    Audio: 'category:music',
                    Images: 'category:images',
                    Documents: 'category:documents',
                  }
                  const targetCategory = categoryMap[type]

                  return (
                    <div
                      key={type}
                      onClick={() =>
                        targetCategory &&
                        navigate(`/explorer/${encodeURIComponent(targetCategory)}`, {
                          state: { fromDashboard: true, initialPath: targetCategory },
                        })
                      }
                      className={`space-y-1.5 ${
                        targetCategory ? 'cursor-pointer p-1.5 -mx-1.5 rounded-lg hover:bg-white/5 transition-colors duration-150' : ''
                      }`}
                      title={targetCategory ? `View all ${type}` : undefined}
                    >
                      <div className="flex items-center justify-between text-xs tabular">
                        <span className="text-gray-300">{type}</span>
                        <span className="text-gray-400 font-mono">
                          {count} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <ProgressBar value={pct} color={barColor} height={4} />
                    </div>
                  )
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
