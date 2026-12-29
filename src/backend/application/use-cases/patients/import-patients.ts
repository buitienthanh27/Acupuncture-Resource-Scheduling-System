import { DomainError } from '../../../domain/shared/domain-error.js'
import { patientData, requireFact, searchKey, type PatientData } from '../../../domain/clinical/intake.js'
import type { Identity, PatientDependencies, PatientStore } from '../../ports/clinical/intake.js'

export const csvHeader = 'internalCode,displayName,phone,birthYear,externalRefCode,gender,notesOperational'
interface Row {
  line: number
  fields: string[]
}
interface Problem {
  line: number
  code: string
}
interface Input {
  csv: string
  previewId?: string
}

function rowsOf(csv: string) {
  const text = csv
    .replace(/^\uFEFF/, '')
    .replaceAll('\r\n', '\n')
    .replaceAll('\r', '\n')
  const rows: Row[] = []
  let fields: string[] = [],
    field = '',
    quoted = false,
    closed = false,
    start = 1,
    line = 1
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? '\n'
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          closed = true
          quoted = false
        }
      } else {
        if (ch === '\n') line++
        field += ch
      }
    } else if (ch === ',' || ch === '\n') {
      fields.push(field)
      field = ''
      closed = false
      if (ch === '\n') {
        if (fields.length > 1 || fields[0]?.trim()) rows.push({ line: start, fields })
        start = ++line
        fields = []
      }
    } else {
      requireFact(!closed, 'INVALID_CSV')
      if (ch === '"') {
        requireFact(!field, 'INVALID_CSV')
        quoted = true
      } else field += ch
    }
  }
  requireFact(
    !quoted && rows.length > 1 && rows[0]!.fields.join(',') === csvHeader && rows[0]!.fields.length === 7,
    'INVALID_CSV'
  )
  return rows.slice(1)
}

function parse(fields: string[]) {
  requireFact(fields.length === 7 && !fields.some((v) => v.includes('\0')), 'INVALID_CSV_ROW')
  const [internalCode = '', displayName = '', phone, birthYear, externalRefCode, gender, notesOperational] = fields.map(
    (s) => s.trim()
  )
  requireFact(gender === '' || gender === 'MALE' || gender === 'FEMALE' || gender === 'OTHER', 'INVALID_GENDER')
  requireFact(!birthYear || /^\d{4}$/.test(birthYear), 'INVALID_YEAR')
  return patientData({
    internalCode,
    displayName,
    phone,
    birthYear: birthYear ? Number(birthYear) : undefined,
    externalRefCode,
    gender: gender || undefined,
    notesOperational
  })
}

async function inspect(store: PatientStore, rows: Row[]) {
  const problems: Problem[] = []
  const valid: { line: number; data: PatientData }[] = []
  const index = new Map<string, number>()
  const keys = (p: PatientData) => [
    'id/' + p.internalCode,
    ...(p.externalRefCode ? ['ref/' + p.externalRefCode] : []),
    ...(p.phone ? ['person/' + p.phone + '/' + searchKey(p.displayName)] : [])
  ]
  for (const { line, fields } of rows) {
    try {
      valid.push({ line, data: parse(fields) })
    } catch (err) {
      if (!(err instanceof DomainError)) throw err
      problems.push({ line, code: err.code })
    }
  }
  const existing = await store.candidates(valid.map((r) => r.data))
  for (const patient of existing) for (const k of keys(patient)) index.set(k, 0)
  const flagged = new Set<number>()
  for (const { line, data } of valid)
    for (const k of keys(data)) {
      const prior = index.get(k)
      if (prior === undefined) {
        index.set(k, line)
        continue
      }
      for (const n of [prior, line])
        if (n && !flagged.has(n)) {
          flagged.add(n)
          problems.push({ line: n, code: k.startsWith('person/') ? 'REVIEW_DUPLICATE' : 'IDENTITY_CONFLICT' })
        }
    }
  return { valid, problems: problems.sort((a, b) => a.line - b.line) }
}

export class ImportPatientsCsv {
  constructor(
    private readonly d: PatientDependencies,
    private readonly digest: (data: string) => string
  ) {}
  async execute(user: Identity, input: Input) {
    const d = this.d
    const previewId = this.digest(JSON.stringify([user.actor, user.epoch, user.expectedConfigVersion, input.csv]))
    const confirming = input.previewId !== undefined
    const operation = 'PATIENTS_IMPORTED'
    const action = { ...user, operation, payload: { previewId } }
    const result = await d.uow.run(async (tx) => {
      await d.security.require(tx, user.actor, 'intake:write')
      const initial = await d.windows.current(tx, false)
      requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
      if (confirming) {
        requireFact(user.key && user.reason.trim() && input.previewId === previewId, 'STALE_PREVIEW')
        const replay = await d.security.claim(tx, action)
        if (replay) return { changed: false, receipt: replay }
      }
      const rows = rowsOf(input.csv)
      const store = d.patients.forTransaction(tx)
      const state = confirming ? await d.windows.current(tx, true) : initial
      requireFact(state.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
      requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
      const { valid, problems } = await inspect(store, rows)
      if (!confirming)
        return {
          changed: false,
          preview: { rows: rows.length, problems, previewId: problems.length ? null : previewId }
        }
      requireFact(problems.length === 0, 'STALE_PREVIEW')
      await d.security.require(tx, user.actor, 'intake:write')
      for (const row of valid) {
        const id = d.uid()
        await store.save({ ...row.data, id, version: 1, historyReviewRequired: false, active: true }, null)
        await d.security.record(tx, {
          actor: user.actor,
          reason: user.reason,
          event: operation,
          entityType: 'patient',
          entity: id,
          at: state.now,
          before: null,
          after: { id, version: 1 }
        })
      }
      const receipt = {
        pending: false,
        value: { created: valid.length },
        ...(await d.revisions.advance(tx, user.actor))
      }
      await d.security.remember(tx, action, receipt)
      return { changed: true, receipt }
    })
    if ('preview' in result) return result.preview
    if (result.changed) {
      try {
        d.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
      } catch {
        d.notifyFailure()
      }
    }
    return result.receipt
  }
}
