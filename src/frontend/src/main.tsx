import { createRoot } from 'react-dom/client'
import {createBrowserRouter,createRoutesFromElements,Route,RouterProvider} from 'react-router'
import {DraftGuard} from './features/DraftGuard'
import {lazy,Suspense} from 'react'
import {Guard} from './features/account/Session'
import {Auth} from './features/account/Auth'
import { App } from './app/App'
import { Office } from './features/resources/Office'
import { HistoryImport } from './features/intake/HistoryImport'
import { SimulationPage } from './features/dispatch/SimulationPage'
import { DispatchPage } from './features/dispatch/Board'
import { Intake } from './features/intake/Intake'

const Recovery=lazy(()=>import('./features/ops/Recovery').then(m=>({default:m.Recovery})))
const Operations=lazy(()=>import('./features/ops/Operations').then(m=>({default:m.Operations})))
const Users=lazy(()=>import('./features/account/Users').then(m=>({default:m.Users})))
const Reports=lazy(()=>import('./features/reports/Reports').then(m=>({default:m.Reports})))
const Audit=lazy(()=>import('./features/reports/Audit').then(m=>({default:m.Audit})))
const Backfill=lazy(()=>import('./features/intake/Backfill').then(m=>({default:m.Backfill})))
const PrintSheet=lazy(()=>import('./features/intake/PrintSheet').then(m=>({default:m.PrintSheet})))
const router=createBrowserRouter(createRoutesFromElements(<>
      <Route path="/" element={<App enter />} />
      <Route path="/login" element={<Auth key="login" mode="login"/>}/>
      <Route path="/setup" element={<Auth key="setup" mode="setup"/>}/>
      <Route path="/recover" element={<Auth key="recover" mode="recover"/>}/>
      <Route element={<DraftGuard><Guard/></DraftGuard>}>
      <Route path="/change-password" element={<Auth key="change" mode="change"/>}/>
      <Route path="/recovery-code" element={<Auth key="rotate" mode="rotate"/>}/>
      <Route path="/users" element={<Users/>}/>
      <Route path="/reports/daily" element={<Reports key="daily" tab="daily"/>}/>
      <Route path="/reports/pending" element={<Reports key="pending" tab="pending"/>}/>
      <Route path="/reports/overruns" element={<Reports key="overruns" tab="overruns"/>}/>
      <Route path="/reports/kpis" element={<Reports key="kpis" tab="kpis"/>}/>
      <Route path="/ops/recovery" element={<Recovery/>}/>
      <Route path="/ops/status" element={<Operations/>}/>
      <Route path="/ops/backups" element={<Operations backups/>}/>
      <Route path="/audit" element={<Audit/>}/>
      <Route path="/intake/backfill" element={<Backfill/>}/>
      <Route path="/intake/print-sheet" element={<PrintSheet/>}/>
      <Route path="/reports" element={<SimulationPage />} />
      <Route path="/board" element={<DispatchPage />} />
      <Route path="/intake" element={<Intake />} />
      <Route path="/intake/history-import" element={<HistoryImport />} />
      <Route path="/resources" element={<Office />} />
      <Route path="/catalog" element={<Office />} />
      </Route>
</>))
createRoot(document.getElementById('root')!).render(
  <Suspense fallback={<p role="status">Đang mở…</p>}><RouterProvider router={router}/></Suspense>
)
