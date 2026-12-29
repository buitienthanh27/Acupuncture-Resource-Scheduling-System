import { lazy } from 'react'

export const Office = lazy(() => import('../features/resources/Office').then((m) => ({ default: m.Office })))
export const HistoryImport = lazy(() => import('../pages/HistoryImport'))
export const SimulationPage = lazy(() =>
  import('../features/dispatch/SimulationPage').then((m) => ({ default: m.SimulationPage }))
)
export const DispatchPage = lazy(() => import('../features/dispatch/Board').then((m) => ({ default: m.DispatchPage })))
export const Intake = lazy(() => import('../features/intake/Intake').then((m) => ({ default: m.Intake })))

export const Recovery = /* @__PURE__ */ lazy(() =>
  import('../features/ops/Recovery').then((m) => ({ default: m.Recovery }))
)
export const Operations = /* @__PURE__ */ lazy(() =>
  import('../features/ops/Operations').then((m) => ({ default: m.Operations }))
)
export const WebSystem = lazy(() => import('../features/account/WebSystem').then((m) => ({ default: m.WebSystem })))
export const Users = lazy(() => import('../features/account/Users').then((m) => ({ default: m.Users })))
export const Reports = lazy(() => import('../features/reports/Reports').then((m) => ({ default: m.Reports })))
export const Audit = lazy(() => import('../features/reports/Audit').then((m) => ({ default: m.Audit })))
export const Backfill = lazy(() => import('../features/intake/Backfill').then((m) => ({ default: m.Backfill })))
export const PrintSheet = lazy(() => import('../features/intake/PrintSheet').then((m) => ({ default: m.PrintSheet })))
