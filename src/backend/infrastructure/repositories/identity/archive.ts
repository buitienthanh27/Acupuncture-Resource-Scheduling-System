import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createPublicKey,
  privateDecrypt,
  publicEncrypt,
  randomBytes,
  randomUUID
} from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { link, readFile, stat, unlink, open } from 'node:fs/promises'
import { join, dirname, basename } from 'node:path'
import { Writable, type Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'

const header = z.strictObject({
  format: z.enum(['CLINICFLOW-LOGICAL-1', 'CLINICFLOW-BASE-1', 'CLINICFLOW-WAL-1']),
  id: z.uuid(),
  datasetId: z.uuid(),
  epoch: z.uuid(),
  keyRef: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  sourceAt: z.int().positive().optional(),
  source: z
    .string()
    .regex(/^[A-F0-9]{24}(?:\.[A-F0-9]{8}\.backup)?$|^[A-F0-9]{8}\.history$/)
    .optional(),
  at: z.int().positive(),
  iv: z.base64(),
  wrapped: z.base64()
})
const manifest = header.extend({
  tag: z.base64(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  size: z.int().positive()
})
type Manifest = z.infer<typeof manifest>
async function checksum(file: string) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}
const aad = (h: z.infer<typeof header>) =>
  Buffer.from(
    JSON.stringify([
      h.format,
      h.id,
      h.datasetId,
      h.epoch,
      h.at,
      h.iv,
      h.wrapped,
      ...(h.source ? [h.source] : []),
      ...(h.keyRef ? [h.keyRef] : []),
      ...(h.sourceAt ? [h.sourceAt] : [])
    ])
  )
// Share the same header checks for a local archive and a digest-pinned remote catalogue.
export function parseArchiveManifest(raw: string, datasetId: string, filename: string) {
  if (Buffer.byteLength(raw) > 16384) throw new Error('MANIFEST_INVALID')
  const m = manifest.parse(JSON.parse(raw))
  if (
    m.datasetId !== datasetId ||
    filename !== m.id + '.json' ||
    m.at > Date.now() ||
    (m.sourceAt !== undefined && (!m.source || m.sourceAt > m.at)) ||
    Buffer.from(m.tag, 'base64').length !== 16 ||
    Buffer.from(m.iv, 'base64').length !== 12
  )
    throw new Error('SOURCE_MISMATCH')
  return m
}

export async function inspectArchive(file: string, datasetId: string) {
  if ((await stat(file)).size > 16384) throw new Error('MANIFEST_INVALID')
  const m = parseArchiveManifest(await readFile(file, 'utf8'), datasetId, basename(file))
  const path = join(dirname(file), m.id + '.enc')
  if ((await stat(path)).size !== m.size || (await checksum(path)) !== m.sha256) throw new Error('ARCHIVE_DAMAGED')
  return { m, path }
}

// Publish the manifest last. A failed dump or a partial write is never a usable generation.
export async function sealArchive(
  stream: Readable,
  completed: Promise<void>,
  directory: string,
  publicPem: string,
  datasetId: string,
  epoch: string,
  format: Manifest['format'] = 'CLINICFLOW-LOGICAL-1',
  source?: string,
  sourceAt?: number
) {
  const recipient = createPublicKey(publicPem)
  if (
    !publicPem.includes('BEGIN PUBLIC KEY') ||
    recipient.asymmetricKeyType !== 'rsa' ||
    (recipient.asymmetricKeyDetails?.modulusLength ?? 0) < 3072
  )
    throw new Error('OWNER_PUBLIC_KEY_REQUIRED')
  const key = randomBytes(32),
    iv = randomBytes(12)
  const keyRef = createHash('sha256')
    .update(recipient.export({ format: 'der', type: 'spki' }))
    .digest('hex')
  const h = header.parse({
    format,
    keyRef,
    id: randomUUID(),
    datasetId,
    epoch,
    source,
    sourceAt,
    at: Date.now(),
    iv: iv.toString('base64'),
    wrapped: publicEncrypt({ key: recipient, oaepHash: 'sha256' }, key).toString('base64')
  })
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  key.fill(0)
  cipher.setAAD(aad(h))
  const prefix = join(directory, h.id)
  const output = prefix + '.enc',
    file = prefix + '.json'
  const result = await Promise.allSettled([
    pipeline(stream, cipher, createWriteStream(output + '.part', { flags: 'wx', mode: 0o600 })),
    completed
  ])
  if (result.some((r) => r.status === 'rejected')) throw new Error('DUMP_FAILED')
  const meta = manifest.parse({
    ...h,
    size: (await stat(output + '.part')).size,
    tag: cipher.getAuthTag().toString('base64'),
    sha256: await checksum(output + '.part')
  })
  await link(output + '.part', output)
  await unlink(output + '.part')
  const { writeFile } = await import('node:fs/promises')
  await writeFile(file + '.part', JSON.stringify(meta), { flag: 'wx', mode: 0o600 })
  await link(file + '.part', file)
  await unlink(file + '.part')
  await inspectArchive(file, datasetId)
  return file
}

// No plaintext bytes leave the verifier before authentication. This does not imply a successful restore.
export async function verifyArchive(file: string, datasetId: string, secret: Buffer) {
  const { m, path } = await inspectArchive(file, datasetId)
  if (m.format === 'CLINICFLOW-WAL-1') throw Error('REQUIRES_BASE')
  let prefix = Buffer.alloc(0)
  await decrypt(
    m,
    path,
    secret,
    new Writable({
      write(chunk: Buffer, _enc, done) {
        if (prefix.length < 5) prefix = Buffer.concat([prefix, chunk.subarray(0, 5 - prefix.length)])
        done()
      }
    })
  )
  if (m.format === 'CLINICFLOW-LOGICAL-1' && prefix.toString('ascii') !== 'PGDMP') throw new Error('NOT_PG_DUMP')
  return { id: m.id, at: m.at, size: m.size, format: m.format }
}
// Authenticate into a private staging directory. The destination is invisible until GCM passes.
export async function decryptArchiveToFile(file: string, datasetId: string, secret: Buffer, destination: string) {
  const { m, path } = await inspectArchive(file, datasetId)
  const temporary = destination + '.partial-' + randomUUID()
  // Claim ownership even if pipeline fails before the first byte is written.
  const reserved = await open(temporary, 'wx', 0o600)
  await reserved.close()
  try {
    // The directory is private to the restore operator and both files use new names.
    const stream = createWriteStream(temporary, { flags: 'r+' })
    try {
      await decrypt(m, path, secret, stream)
    } finally {
      stream.destroy()
      await new Promise<void>((resolve) => {
        if (stream.closed) resolve()
        else stream.once('close', resolve)
      })
    }
    const handle = await open(temporary, 'r+')
    try {
      await handle.sync()
    } finally {
      await handle.close()
    }
    await link(temporary, destination)
    return m
  } finally {
    await unlink(temporary)
  }
}
// Size-limited to synthetic drills. Authenticate the entire payload before exposing any bytes.
export async function openDrillArchive(
  file: string,
  datasetId: string,
  secret: Buffer,
  format: Manifest['format'] = 'CLINICFLOW-LOGICAL-1'
) {
  const { m, path } = await inspectArchive(file, datasetId)
  if (m.format !== format || m.size > 128 * 1024 * 1024) throw Error('DRILL_SIZE')
  const bytes = Buffer.alloc(m.size)
  let offset = 0
  try {
    await decrypt(
      m,
      path,
      secret,
      new Writable({
        write(chunk: Buffer, _enc, done) {
          offset += chunk.copy(bytes, offset)
          done()
        }
      })
    )
    if (offset !== m.size || (format === 'CLINICFLOW-LOGICAL-1' && bytes.subarray(0, 5).toString('ascii') !== 'PGDMP'))
      throw Error('NOT_PG_DUMP')
    return bytes
  } catch (error) {
    bytes.fill(0)
    throw error
  }
}
async function decrypt(m: Manifest, path: string, secret: Buffer, destination: Writable) {
  const key = privateDecrypt({ key: secret, oaepHash: 'sha256' }, Buffer.from(m.wrapped, 'base64'))
  try {
    const cipher = createDecipheriv('aes-256-gcm', key, Buffer.from(m.iv, 'base64'))
    cipher.setAAD(aad(m))
    cipher.setAuthTag(Buffer.from(m.tag, 'base64'))
    await pipeline(createReadStream(path), cipher, destination)
  } finally {
    key.fill(0)
  }
}
