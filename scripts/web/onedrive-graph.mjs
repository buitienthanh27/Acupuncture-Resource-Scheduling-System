// OC-07 8.8 · Microsoft 365 public cloud only. Never forward a Graph bearer token to a download URL.
import { setTimeout as delay } from 'node:timers/promises'
import { z } from 'zod'

const itemId = z.string().regex(/^[A-Za-z0-9!_-]{1,256}$/)
export const account = {
  tenantId: z.uuid(),
  clientId: z.uuid(),
  driveId: itemId,
  downloadHost: z.string().regex(/^[a-z0-9-]+\.sharepoint\.com$/)
}
const credentials = z.strictObject(account)
const objectName = z.string().regex(/^cf-(?:block-[0-9a-f]{64}\.bin|snapshot-[0-9a-f]{64}\.json)$/)
const base = 'https://graph.microsoft.com/v1.0/drives/'
const transient = new Set([408, 429, 500, 502, 503, 504])

async function bytes(response, max) {
  if (!response.body || Number(response.headers.get('content-length')) > max) throw Error('REMOTE_SIZE')
  let size = 0
  const chunks = []
  for await (const part of response.body) {
    size += part.length
    if (size > max) throw Error('REMOTE_SIZE')
    chunks.push(part)
  }
  return Buffer.concat(chunks, size)
}

export function oneDrive(input, readSecret, { request = fetch, sleep = delay } = {}) {
  const { tenantId, clientId, driveId, downloadHost } = credentials.parse(input)
  const drive = base + driveId
  let auth, root
  async function send(url, init, accept) {
    const res = await request(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(90000) })
    if (transient.has(res.status)) {
      const retry = res.headers.get('retry-after')
      const wait = retry === null ? 0 : /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()
      await res.body?.cancel()
      throw Object.assign(Error('REMOTE_RETRY'), { wait })
    }
    if (!accept.includes(res.status)) {
      await res.body?.cancel()
      if (res.status === 401) auth = undefined
      throw Error(
        [401, 403].includes(res.status) ? 'REMOTE_ACCESS' : res.status === 507 ? 'REMOTE_QUOTA' : 'REMOTE_REJECTED'
      )
    }
    return res
  }
  async function retry(job) {
    for (let n = 0; ; n++) {
      try {
        return await job()
      } catch (e) {
        const network = e instanceof TypeError || ['AbortError', 'TimeoutError'].includes(e.name)
        if (!network && e.message !== 'REMOTE_RETRY') throw e
        const wait = Math.max(1000 * 2 ** n, e.wait ?? 0)
        if (n >= 3 || !Number.isFinite(wait) || wait > 60000) throw Error('REMOTE_RETRY')
        await sleep(wait)
      }
    }
  }
  async function headers() {
    if (!auth || auth.until < Date.now()) {
      const secret = (await readSecret()).trim()
      if (!secret) throw Error('REMOTE_ACCESS')
      const res = await send(
        'https://login.microsoftonline.com/' + tenantId + '/oauth2/v2.0/token',
        {
          method: 'POST',
          body: new URLSearchParams({
            client_id: clientId,
            scope: 'https://graph.microsoft.com/.default',
            grant_type: 'client_credentials',
            client_secret: secret
          })
        },
        [200]
      )
      const token = z
        .object({ access_token: z.string().min(1), expires_in: z.number().positive() })
        .parse(JSON.parse((await bytes(res, 65536)).toString()))
      auth = { token: token.access_token, until: Date.now() + 1000 * (token.expires_in - 60) }
    }
    return { Authorization: 'Bearer ' + auth.token }
  }
  async function url(name) {
    objectName.parse(name)
    if (!root) {
      const res = await send(drive + '/special/approot', { headers: await headers() }, [200])
      const item = JSON.parse((await bytes(res, 65536)).toString())
      // Graph may return just webUrl and specialFolder for approot, without parentReference.
      const returnedDrive = item.parentReference?.driveId
      const verifiedSite =
        typeof item.webUrl === 'string' &&
        URL.canParse(item.webUrl) &&
        new URL(item.webUrl).origin === 'https://' + downloadHost
      if (
        !item.folder ||
        item.specialFolder?.name !== 'approot' ||
        (returnedDrive === undefined ? !verifiedSite : returnedDrive !== driveId) ||
        (item.webUrl !== undefined && !verifiedSite)
      )
        throw Error('REMOTE_DRIVE')
      root = drive + '/items/' + itemId.parse(item.id) + ':/'
    }
    return root + name + ':/content'
  }
  async function get(name, max) {
    let response = await send(await url(name), { headers: await headers() }, [200, 302, 404])
    if (response.status === 404) {
      await response.body?.cancel()
      return null
    }
    if (response.status === 302) {
      const link = response.headers.get('location')
      await response.body?.cancel()
      if (!link || !URL.canParse(link)) throw Error('REMOTE_REDIRECT')
      const to = new URL(link)
      if (to.protocol !== 'https:' || to.host !== downloadHost || to.username || to.password)
        throw Error('REMOTE_REDIRECT')
      response = await send(to.href, {}, [200])
    }
    return bytes(response, max)
  }
  return {
    get: (name, max) => retry(() => get(name, max)),
    // Retry the entire read-before-write on lost acknowledgements, never blind overwrite.
    putChecked(name, data) {
      return retry(async () => {
        let actual = await get(name, data.length)
        if (actual === null) {
          const res = await send(
            (await url(name)) + '?@microsoft.graph.conflictBehavior=fail',
            {
              method: 'PUT',
              headers: { ...(await headers()), 'Content-Type': 'application/octet-stream', 'If-None-Match': '*' },
              body: data
            },
            [200, 201, 409, 412]
          )
          await res.body?.cancel()
          actual = await get(name, data.length)
          if (actual === null) throw Error('REMOTE_RETRY')
        }
        if (!actual.equals(data)) throw Error('REMOTE_MISMATCH')
      })
    }
  }
}
