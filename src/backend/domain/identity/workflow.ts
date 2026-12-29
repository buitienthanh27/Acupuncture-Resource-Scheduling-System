// A switch restricts an operation only after the caller checks the actor and assigned work.
type Switches = Record<'qr' | 'drafts' | 'history' | 'simulation' | 'services' | 'allocation', boolean>
export function workflowAccess(flags: Switches) {
  return {
    qr: flags.qr,
    createDraft: flags.drafts,
    finishAssignedDraft: true,
    history: flags.history,
    simulation: flags.simulation,
    viewServices: flags.services,
    viewAllocation: flags.services && flags.allocation
  }
}
