// LAN-06-S1 · trusted checkout only. Fetch public run metadata, never upload the local receipt or run bundled code.
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { fingerprint } from './local-handoff.mjs'
import { readReleaseScope } from './release-scope.mjs'
import { compareDeliveryBytes, cleanHandoff } from './review-local.mjs'

const repository = 'buitienthanh27/Acupuncture-Resource-Scheduling-System'
const limit = 32 * 1024 * 1024

export function reviewGithub(handoff, runId, run, list, bytes) {
  const head = handoff.revision.head
  if (
    !Number.isSafeInteger(runId) ||
    runId < 1 ||
    run.id !== runId ||
    run.repository?.full_name !== repository ||
    run.head_repository?.full_name !== repository ||
    run.head_branch !== 'main' ||
    run.head_sha !== head ||
    run.event !== 'push' ||
    run.path !== '.github/workflows/clinicflow.yml' ||
    run.status !== 'completed' ||
    run.conclusion !== 'success' ||
    !Number.isSafeInteger(run.run_attempt) ||
    run.run_attempt < 1
  )
    throw Error('UNEXPECTED_GITHUB_RUN')
  const name = 'clinicflow-' + head + '-' + run.run_attempt
  const matches = list.artifacts.filter((item) => item.name === name)
  const artifact = matches[0]
  if (
    list.total_count !== list.artifacts.length ||
    matches.length !== 1 ||
    artifact.expired !== false ||
    !Number.isSafeInteger(artifact.id) ||
    artifact.id < 1 ||
    artifact.workflow_run?.id !== runId ||
    artifact.workflow_run.head_sha !== head ||
    artifact.workflow_run.head_branch !== 'main'
  )
    throw Error('UNEXPECTED_GITHUB_ARTIFACT')
  const zipSha256 = fingerprint(bytes)
  if (bytes.length > limit || bytes.length !== artifact.size_in_bytes || artifact.digest !== 'sha256:' + zipSha256)
    throw Error('ZIP_DIGEST_MISMATCH')

  const remaining = new Set(['clinicflow.tar.gz', 'inventory.json'])
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (!remaining.delete(name) || originalSize < 1 || originalSize > limit) throw Error('INVALID_ZIP_CONTENTS')
      return true
    }
  })
  if (remaining.size) throw Error('INVALID_ZIP_CONTENTS')
  const archive = files['clinicflow.tar.gz']
  const metadata = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['inventory.json']))
  const deliverySha256 = compareDeliveryBytes(handoff, archive, metadata, metadata.sha256)
  return {
    ...handoff,
    githubRunId: runId,
    attempt: run.run_attempt,
    artifactId: artifact.id,
    zipSha256,
    deliverySha256,
    releaseDecision: null
  }
}

async function get(path) {
  const response = await fetch('https://api.github.com/repos/' + repository + '/actions/runs/' + path, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ClinicFlow-local-release-review' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('GITHUB_HTTP_' + response.status)
  return response.json()
}

if (import.meta.main) {
  const [folder, proof, head, id, zip] = process.argv.slice(2)
  if (process.argv.length !== 7 || !/^[1-9]\d{0,14}$/.test(id)) throw Error('EXPECTED_G5_PROOF_COMMIT_RUN_ZIP')
  const handoff = cleanHandoff(folder, proof, head)
  // Pin the release scope to the tested commit even if the current checkout has moved on.
  const scopeAtCommit = readReleaseScope((file) =>
    execFileSync('git', ['show', head + ':' + file], { encoding: 'utf8' })
  )
  const stat = lstatSync(zip)
  if (!stat.isFile() || stat.size > limit) throw Error('INVALID_ZIP_FILE')
  const [run, list] = await Promise.all([get(id), get(id + '/artifacts?per_page=100')])
  console.log(
    JSON.stringify({ ...reviewGithub(handoff, Number(id), run, list, readFileSync(zip)), scopeAtCommit }, null, 2)
  )
}
