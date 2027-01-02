// Use the same isolated cluster and status checks as the combined audit.
// The original snapshot in this folder must never be overwritten.
import { runAudit } from './run-live-audit.mjs'

await runAudit({ pgOnly: true })
