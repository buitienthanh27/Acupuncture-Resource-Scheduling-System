import { createHash, createHmac } from 'node:crypto'
import { open } from 'node:fs/promises'

// Main-only. The destination is selected by the native host. Neither a path,
// an attestation nor the per-launch key belongs in a renderer IPC payload.
export async function persistDailyFile(
  destination: string,
  launchKey: string,
  download: { exportId: string; bytes: Uint8Array },
  confirm: (exportId: string, sha256: string, proof: string) => Promise<void>
) {
  const { bytes, exportId } = download
  const expected = createHash('sha256').update(bytes).digest('hex')
  // Do not silently replace a previous report when an amended one is issued.
  const file = await open(destination, 'wx+', 0o600)
  let digest: string
  try {
    await file.writeFile(bytes)
    await file.sync()
    const hash = createHash('sha256')
    for await (const chunk of file.createReadStream({ start: 0, autoClose: false })) hash.update(chunk)
    digest = hash.digest('hex')
    if (digest !== expected) throw new Error('Incomplete daily report')
  } finally {
    await file.close()
  }
  const proof = createHmac('sha256', launchKey)
    .update('daily-save:' + exportId + ':' + digest)
    .digest('hex')
  await confirm(exportId, digest, proof)
}
