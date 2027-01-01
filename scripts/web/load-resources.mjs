// OC-07 8.12, 8.24. These observations describe one disposable exercise, never the clinic's host.
const backupStages = ['rotate', 'load-station', 'load-portal', 'load-reports', 'load-writes', 'committed-base']
const restoreStages = ['committed-restore', 'restore-1', 'restore-2']

function integer(value, minimum = 1) {
  if (!Number.isSafeInteger(value) || value < minimum) throw Error('INVALID_RESOURCE_SAMPLE')
  return value
}

// Docs/architecture/08-web-vps.md. Decimal GB, one disk, no assumed compression.
export function diskScenarios() {
  const visitsPerYear = 120 * 300
  return [50000, 100000].flatMap((bytesPerVisit) =>
    [5, 10].map((years) => {
      const visits = years * visitsPerYear
      const dataGB = (visits * bytesPerVisit) / 1e9
      return {
        years,
        visits,
        bytesPerVisit,
        dataGB,
        twoBasesGB: dataGB * 2,
        diskGB: Math.ceil((5 * dataGB + 40) / 0.75)
      }
    })
  )
}

export function reviewResources(input) {
  const stages = {}
  for (const label of [...backupStages, ...restoreStages]) {
    const stage = input?.stages?.[label]
    if (!stage) throw Error('MISSING_RESOURCE_STAGE ' + label)
    stages[label] = {
      samples: integer(stage.samples, 2),
      elapsedMs: integer(stage.elapsedMs),
      volumeDeltaBytes: integer(stage.volumeDeltaBytes, 0),
      nodeRssBytes: integer(stage.nodeRssBytes)
    }
  }
  const copies = input.copies
  if (!Array.isArray(copies) || copies.length !== 2) throw Error('TWO_RESTORE_RESULTS_REQUIRED')
  const restores = copies.map((copy, index) => {
    if (copy?.ordinal !== index + 1) throw Error('RESTORE_ORDER')
    const elapsedMs = integer(copy.elapsedMs)
    if (elapsedMs < stages['restore-' + copy.ordinal].elapsedMs) throw Error('RESTORE_INTERVAL')
    return {
      ordinal: copy.ordinal,
      elapsedMs,
      archiveBytes: integer(copy.archiveBytes),
      clusterBytes: integer(copy.clusterBytes)
    }
  })
  const workspace = {}
  for (const key of ['source', 'retainedPair', 'firstTwoBaseRuns', 'twoRestoreWorkspace']) {
    workspace[key] = integer(input.workspace?.[key])
  }
  const highest = (labels) => Math.max(...labels.map((name) => stages[name].volumeDeltaBytes))
  return {
    stages,
    copies: restores,
    workspace,
    sampledPeak: {
      backupVolumeDeltaBytes: highest(backupStages),
      restoreVolumeDeltaBytes: highest(restoreStages),
      nodeRssBytes: Math.max(...Object.values(stages).map((stage) => stage.nodeRssBytes))
    }
  }
}
