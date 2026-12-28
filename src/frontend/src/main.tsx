import {WebStartup} from './features/account/WebStartup'
import {FeaturePage} from './features/account/FeatureGate'
import './shared/styles/tokens.css'
import {LoadingSkeleton} from './shared/ui/Workspace'
import {Worklist} from './features/account/Worklist'
import { createRoot } from 'react-dom/client'
import {createBrowserRouter,createRoutesFromElements,Navigate,Route,RouterProvider} from 'react-router'
import {DraftGuard} from './features/DraftGuard'
import {lazy,Suspense} from 'react'
import {Guard} from './features/account/Session'
import {Auth} from './features/account/Auth'
import { App } from './app/App'
import { DeskLayout } from './features/resources/DeskLayout'

const Office=lazy(()=>import('./features/resources/Office').then(m=>({default:m.Office})))
const HistoryImport=lazy(()=>import('./pages/HistoryImport'))
const SimulationPage=lazy(()=>import('./features/dispatch/SimulationPage').then(m=>({default:m.SimulationPage})))
const DispatchPage=lazy(()=>import('./features/dispatch/Board').then(m=>({default:m.DispatchPage})))
const Intake=lazy(()=>import('./features/intake/Intake').then(m=>({default:m.Intake})))

const Recovery=/* @__PURE__ */ lazy(()=>import('./features/ops/Recovery').then(m=>({default:m.Recovery})))
const Operations=/* @__PURE__ */ lazy(()=>import('./features/ops/Operations').then(m=>({default:m.Operations})))
const WebSystem=lazy(()=>import('./features/account/WebSystem').then(m=>({default:m.WebSystem})))
const Users=lazy(()=>import('./features/account/Users').then(m=>({default:m.Users})))
const Reports=lazy(()=>import('./features/reports/Reports').then(m=>({default:m.Reports})))
const Audit=lazy(()=>import('./features/reports/Audit').then(m=>({default:m.Audit})))
const Backfill=lazy(()=>import('./features/intake/Backfill').then(m=>({default:m.Backfill})))
const PrintSheet=lazy(()=>import('./features/intake/PrintSheet').then(m=>({default:m.PrintSheet})))
const web=import.meta.env.MODE==='web'
const router=createBrowserRouter(createRoutesFromElements(<>
      <Route path="/" element={web?<Navigate to="/board" replace/>:<App enter />} />
      <Route path="/login" element={<Auth key="login" mode="login"/>}/>
      {!web&&<Route path="/setup" element={<Auth key="setup" mode="setup"/>}/>}
      {!web&&<Route path="/recover" element={<Auth key="recover" mode="recover"/>}/>}
      <Route element={<DraftGuard><Guard/></DraftGuard>}>
      <Route path="/change-password" element={<Auth key="change" mode="change"/>}/>
      {!web&&<Route path="/recovery-code" element={<Auth key="rotate" mode="rotate"/>}/>}
      {!web&&<Route path="/ops/recovery" element={<Suspense fallback={<p role="status">Đang mở…</p>}><Recovery/></Suspense>}/>}
      {web&&<Route path="/worklist" element={<Suspense fallback={<LoadingSkeleton label="Đang mở vị trí…"/>}><Worklist/></Suspense>}
        errorElement={<main role="alert">Chưa mở được vị trí. <button onClick={()=>window.location.reload()}>Tải lại</button></main>}/>}
      <Route element={<DeskLayout/>}>
      <Route path="/users" element={web?<WebSystem tab="accounts"/>:<Users/>}/>
      {web&&<>
        <Route path="/role-templates" element={<WebSystem tab="templates"/>}/>
        <Route path="/settings" element={<WebSystem tab="settings"/>}/>
        <Route path="/sessions" element={<WebSystem tab="sessions"/>}/>
      </>}
      <Route path="/reports/daily" element={<Reports tab="daily"/>}/>
      {import.meta.env.MODE==='web'&&<Route path="/reports/discharges" element={<Reports tab="discharges"/>}/>}
      <Route path="/reports/pending" element={<Reports tab="pending"/>}/>
      <Route path="/reports/overruns" element={<Reports tab="overruns"/>}/>
      <Route path="/reports/kpis" element={<Reports tab="kpis"/>}/>
      {!web&&<Route path="/ops/status" element={<Operations/>}/>}
      {!web&&<Route path="/ops/backups" element={<Operations backups/>}/>}
      <Route path="/audit" element={<Audit/>}/>
      <Route path="/intake/backfill" element={<Backfill/>}/>
      <Route path="/intake/print-sheet" element={<PrintSheet/>}/>
      <Route path="/reports" element={<Navigate to="/reports/kpis" replace/>} />
      <Route path="/simulation" element={<FeaturePage name="simulation"><SimulationPage /></FeaturePage>} />
      <Route path="/board" element={<DispatchPage />} />
      <Route path="/intake" element={<Intake />} />
      <Route path="/intake/history-import" element={<FeaturePage name="history"><HistoryImport /></FeaturePage>} />
      <Route path="/resources" element={<Office />} />
      <Route path="/catalog" element={<Office />} />
      </Route>
      </Route>
</>))
createRoot(document.getElementById('root')!).render(
  web?<WebStartup><RouterProvider router={router}/></WebStartup>:<RouterProvider router={router}/>
)
