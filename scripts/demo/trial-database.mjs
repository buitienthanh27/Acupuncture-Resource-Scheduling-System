// Dedicated, loopback-only PostgreSQL 18 for the hands-on trial. No Docker or .env changes.
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { basename, dirname, join } from 'node:path'
import { Client } from 'pg'
import { sandbox } from './database.mjs'

async function temporaryPort() {
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  return port
}

export async function isolatedTrialDatabase({ emptyCluster = false } = {}) {
  if (process.env.NODE_ENV === 'production') throw Error('Không chạy thử trong production')
  const bin = await realpath(process.env.CLINICFLOW_DRILL_BIN || 'tmp/pgsql/bin')
  const pg = async (name, args) => {
    const executable = join(bin, process.platform === 'win32' ? name + '.exe' : name)
    const child = spawn(executable, args, { windowsHide: true, stdio: 'ignore' })
    const [status] = await once(child, 'exit')
    if (status !== 0) throw Error(name + ' không hoàn thành')
  }
  await mkdir('tmp', { recursive: true })
  const parent = await realpath('tmp')
  const dir = await mkdtemp(join(parent, 'cf-trial-'))
  const data = join(dir, 'db')
  const user = 'clinicflow_dev'
  const database = 'clinicflow_test'
  const password = randomUUID()
  const pw = join(dir, 'init')
  const pidFile = join(data, 'postmaster.pid')
  const readPid = async () => (await readFile(pidFile, 'utf8')).split(/\r?\n/)[0]
  let pid
  let starting = false
  async function dispose() {
    if (dirname(dir) !== parent || !/^cf-trial-[a-zA-Z0-9]{6}$/.test(basename(dir)) || (await realpath(dir)) !== dir)
      throw Error('Sai thư mục thử')
    if (pid) {
      if ((await realpath(data)) !== data || !/^\d+$/.test(pid) || (await readPid()) !== pid)
        throw Error('Sai cụm dữ liệu thử')
      await pg('pg_ctl', ['stop', '-D', data, '-m', 'fast', '-w', '-t', '30'])
    }
    await rm(dir, { recursive: true, maxRetries: 3 })
  }
  try {
    await writeFile(pw, password, { flag: 'wx', mode: 0o600 })
    try {
      await pg('initdb', [
        '-D',
        data,
        '-U',
        user,
        '--auth=scram-sha-256',
        '--pwfile=' + pw,
        '--locale=C',
        '--encoding=UTF8'
      ])
    } finally {
      await unlink(pw)
    }
    if ((await readFile(join(data, 'PG_VERSION'), 'utf8')).trim() !== '18') throw Error('Cần PostgreSQL 18')
    const port = await temporaryPort()
    // If startup fails, keep the directory for inspection. Never remove a possibly running server.
    starting = true
    await pg('pg_ctl', [
      'start',
      '-D',
      data,
      '-l',
      join(dir, 'server.log'),
      '-o',
      '-p ' + port + ' -h 127.0.0.1',
      '-w',
      '-t',
      '30'
    ])
    pid = await readPid()
    if (emptyCluster) return { bin, port, user, password, close: dispose }
    for (const name of ['postgres', database]) {
      const client = new Client({
        host: '127.0.0.1',
        port,
        user,
        password,
        database: name,
        connectionTimeoutMillis: 5000
      })
      await client.connect()
      try {
        await client.query(
          name === 'postgres'
            ? 'CREATE DATABASE clinicflow_test'
            : 'CREATE EXTENSION btree_gist; CREATE EXTENSION pg_trgm'
        )
      } finally {
        await client.end()
      }
    }
    const db = await sandbox({
      env: {
        NODE_ENV: 'test',
        CLINICFLOW_DB_NAME: database,
        CLINICFLOW_TEST_DB: database,
        CLINICFLOW_DB_USER: user,
        CLINICFLOW_DB_PORT: String(port),
        CLINICFLOW_DB_PASSWORD: password
      }
    })
    return {
      ...db,
      close: async () => {
        try {
          await db.close()
        } finally {
          await dispose()
        }
      }
    }
  } catch (error) {
    if (!starting || pid) await dispose()
    throw error
  }
}
