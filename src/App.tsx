import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { ThemeProvider } from './hooks/useTheme'
import { PerformanceProfileProvider } from './hooks/usePerformanceProfile'
import { ScanProvider } from './context/ScanContext'

const FileExplorer = lazy(() => import('./pages/FileExplorer').then((m) => ({ default: m.FileExplorer })))
const StorageAnalyzer = lazy(() => import('./pages/StorageAnalyzer').then((m) => ({ default: m.StorageAnalyzer })))
const WirelessTransfer = lazy(() => import('./pages/WirelessTransfer').then((m) => ({ default: m.WirelessTransfer })))
const RecentFiles = lazy(() => import('./pages/RecentFiles').then((m) => ({ default: m.RecentFiles })))
const Favorites = lazy(() => import('./pages/Favorites').then((m) => ({ default: m.Favorites })))
const Trash = lazy(() => import('./pages/Trash').then((m) => ({ default: m.Trash })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))

export default function App() {
  return (
    <ThemeProvider>
      <PerformanceProfileProvider>
        <ScanProvider>
          <HashRouter>
            <Suspense fallback={<div className="flex-1 h-full bg-[#0a0a0f]" />}>
              <Routes>
                <Route path="/" element={<AppLayout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="explorer" element={<FileExplorer />} />
                  <Route path="explorer/:encodedPath" element={<FileExplorer />} />
                  <Route path="analyzer" element={<StorageAnalyzer />} />
                  <Route path="transfer" element={<WirelessTransfer />} />
                  <Route path="recent" element={<RecentFiles />} />
                  <Route path="favorites" element={<Favorites />} />
                  <Route path="trash" element={<Trash />} />
                  <Route path="settings" element={<Settings />} />
                </Route>
              </Routes>
            </Suspense>
          </HashRouter>
        </ScanProvider>
      </PerformanceProfileProvider>
    </ThemeProvider>
  )
}
