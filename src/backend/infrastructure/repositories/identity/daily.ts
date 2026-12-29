import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { inspectArchive } from './archive.js'
import { measureTarget, writeSnapshot } from './monitor.js'

const day = (at: number) => Math.floor((at + 7 * 3600000) / 86400000)
type Job = {
  directory: string
  target: string
  datasetId: string
  epoch: string
  estimate: number
  beforeUpdate?: boolean
}

// Run only inside the scheduler's single-writer lock. Scan published manifests after a crash.
// Retention is independent of the displayed inventory. No age or count based removal.
export async function dailyBase(job: Job, create: () => Promise<string>) {
  const { directory, target, datasetId, epoch, estimate } = job
  const path = join(directory, 'archive.json')
  const result = {
    datasetId,
    epoch,
    failed: true,
    requiredBytes: estimate,
    walAt: null,
    generations: [] as {
      id: string
      datasetId: string
      epoch: string
      size: number
      completedAt: number
      verifiedAt: number | null
      uploaded: boolean
      catchUp: boolean
    }[]
  }
  const publish = () => writeSnapshot(path, { ...result, asOf: Date.now() })
  try {
    const space = await measureTarget(target, datasetId, estimate)
    if (space.missing || space.freeBytes === null) throw Error('TARGET')
    const files = []
    for (const name of await readdir(target)) {
      if (!/^[0-9a-f-]{36}\.json$/i.test(name)) continue
      const file = join(target, name)
      if ((await stat(file)).size > 16384) throw Error('MANIFEST')
      const meta = JSON.parse(await readFile(file, 'utf8'))
      if (meta.format === 'CLINICFLOW-BASE-1' && meta.epoch === epoch && meta.datasetId === datasetId)
        files.push({ file, at: meta.at })
    }
    const started = Date.now()
    let current = false
    async function include(file: string) {
      const { m } = await inspectArchive(file, datasetId)
      if (m.format !== 'CLINICFLOW-BASE-1' || m.epoch !== epoch) throw Error('WRONG_GENERATION')
      const completedAt = Math.max(m.at, Math.floor((await stat(file)).mtimeMs))
      if (completedAt > Date.now()) throw Error('FUTURE')
      const midnight = day(m.at) * 86400000 - 7 * 3600000
      result.generations.push({
        id: m.id,
        datasetId,
        epoch,
        completedAt,
        verifiedAt: Date.now(),
        size: m.size,
        uploaded: false,
        catchUp: m.at - midnight >= 60000
      })
      current ||= day(m.at) === day(started)
    }
    // Verify the two most recent ciphertexts. Never silently reuse a damaged generation.
    for (const entry of files.sort((a, b) => b.at - a.at).slice(0, 2)) {
      try {
        await include(entry.file)
      } catch {
        continue
      }
    }
    if (!current || job.beforeUpdate) {
      if (space.freeBytes < estimate) throw Error('SPACE')
      await include(await create())
      if (!current) throw Error('MISSED_DAY')
    }
    result.failed = false
    return result.generations.length
  } finally {
    await publish()
  }
}
