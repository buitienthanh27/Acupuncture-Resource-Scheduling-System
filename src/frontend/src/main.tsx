import LoadingSkeleton from './components/LoadingSkeleton'
import { WebStartup } from './features/account/WebStartup'
import { FeaturePage } from './features/account/FeatureGate'
import './shared/styles/tokens.css'
import { Worklist } from './features/account/Worklist'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, createRoutesFromElements, Navigate, Route, RouterProvider } from 'react-router'
import { DraftGuard } from './features/DraftGuard'
import { Suspense } from 'react'
import { Guard, RetiredPaperLink } from './features/account/Session'
import { Auth } from './features/account/Auth'
import { App } from './app/App'
import { DeskLayout } from './features/resources/DeskLayout'
import {
  Office,
  HistoryImport,
  SimulationPage,
  DispatchPage,
  Intake,
  Recovery,
  Operations,
  WebSystem,
  Users,
  Reports,
  Audit,
  Backfill,
  PrintSheet
} from './app/LazyPages'

const web = import.meta.env.MODE === 'web'
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path='/' element={web ? <Navigate to='/board' replace /> : <App enter />} />
      <Route path='/login' element={<Auth key='login' mode='login' />} />
      {!web && <Route path='/setup' element={<Auth key='setup' mode='setup' />} />}
      {!web && <Route path='/recover' element={<Auth key='recover' mode='recover' />} />}
      <Route
        element={
          <DraftGuard>
            <Guard />
          </DraftGuard>
        }
      >
        <Route path='/change-password' element={<Auth key='change' mode='change' />} />
        {!web && <Route path='/recovery-code' element={<Auth key='rotate' mode='rotate' />} />}
        {!web && (
          <Route
            path='/ops/recovery'
            element={
              <Suspense fallback={<LoadingSkeleton variant='list' label='Đang mở…' />}>
                <Recovery />
              </Suspense>
            }
          />
        )}
        {web && (
          <Route
            path='/worklist'
            element={
              <Suspense fallback={<LoadingSkeleton label='Đang mở vị trí…' />}>
                <Worklist />
              </Suspense>
            }
            errorElement={
              <main role='alert'>
                Chưa mở được vị trí. <button onClick={() => window.location.reload()}>Tải lại</button>
              </main>
            }
          />
        )}
        {web && (
          <>
            <Route path='/intake/print-sheet' element={<RetiredPaperLink print />} />
            <Route path='/intake/backfill' element={<RetiredPaperLink print={false} />} />
          </>
        )}
        <Route element={<DeskLayout />}>
          <Route path='/users' element={web ? <WebSystem tab='accounts' /> : <Users />} />
          {web && (
            <>
              <Route path='/role-templates' element={<WebSystem tab='templates' />} />
              <Route path='/settings' element={<WebSystem tab='settings' />} />
              <Route path='/sessions' element={<WebSystem tab='sessions' />} />
            </>
          )}
          <Route path='/reports/daily' element={<Reports tab='daily' />} />
          {import.meta.env.MODE === 'web' && (
            <>
              <Route path='/reports/discharges' element={<Reports tab='discharges' />} />
              <Route path='/reports/services' element={<Reports tab='services' />} />
            </>
          )}
          <Route path='/reports/pending' element={<Reports tab='pending' />} />
          <Route path='/reports/overruns' element={<Reports tab='overruns' />} />
          <Route path='/reports/kpis' element={<Reports tab='kpis' />} />
          {!web && <Route path='/ops/status' element={<Operations />} />}
          {!web && <Route path='/ops/backups' element={<Operations backups />} />}
          <Route path='/audit' element={<Audit />} />
          {!web && (
            <>
              <Route path='/intake/backfill' element={<Backfill />} />
              <Route path='/intake/print-sheet' element={<PrintSheet />} />
            </>
          )}
          <Route path='/reports' element={<Navigate to='/reports/kpis' replace />} />
          <Route
            path='/simulation'
            element={
              <FeaturePage name='simulation'>
                <SimulationPage />
              </FeaturePage>
            }
          />
          <Route path='/board' element={<DispatchPage />} />
          <Route path='/intake' element={<Intake />} />
          <Route
            path='/intake/history-import'
            element={
              <FeaturePage name='history'>
                <HistoryImport />
              </FeaturePage>
            }
          />
          <Route path='/resources' element={<Office />} />
          <Route path='/catalog' element={<Office />} />
        </Route>
      </Route>
    </>
  )
)
createRoot(document.getElementById('root')!).render(
  web ? (
    <WebStartup>
      <RouterProvider router={router} />
    </WebStartup>
  ) : (
    <RouterProvider router={router} />
  )
)
