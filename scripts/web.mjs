import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { access,readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { createApp } from '../dist/backend/bootstrap/app.js'
import { createAppContainer } from '../dist/backend/bootstrap/container.js'
import { disableDemoImages, sandbox } from './demo/database.mjs'
import { localPortal, seedPositions } from './demo/positions.mjs'
import { demoFixture } from './demo/seed.mjs'
import { seedPatientDirectory,seedPatientDay } from './demo/patients.mjs'

// Bookmarks for the existing tabbed screens. Keep the original query URLs usable.
const links = new Map([
  ['/intake/queue', '/intake?tab=queue'],
  ['/resources/staff', '/resources?tab=staff'],
  ['/resources/rooms', '/resources?tab=rooms'],
  ['/resources/calendar', '/resources?tab=calendar'],
  ['/catalog/procedures', '/catalog'],
  ...['conditions', 'packages', 'diagnosis-codes', 'policies', 'preferences'].map(tab => ['/catalog/' + tab, '/catalog?tab=' + tab]),
])
const desktopOnly = /^\/(?:setup|recover|recovery-code|ops|api\/v1\/(?:auth\/owner|ops\/(?:status|backup-space-threshold|acknowledge|recovery)|system\/startup))(?:\/|$)/i

export async function startLocalWeb({ port = 5173, team = false, dispatch = false, patients = false,
  createDb = sandbox, prepareSample, onReminder, legacyPolicy, periodPolicy, imagePolicy, password = randomUUID(), emptyQueue = false } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid web port')
  const assets = resolve(process.env.CLINICFLOW_WEB_ASSETS??'dist/web')
  await access(resolve(assets, 'index.html'))
  let app, db, container, portal, host, closing
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (!app) return res.writeHead(503).end()
    if (req.socket.remoteAddress !== '127.0.0.1' || req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== 'http://' + host) ||
        req.headers['sec-fetch-site'] === 'cross-site' && !['GET', 'HEAD'].includes(req.method)) {
      return res.writeHead(403).end()
    }
    const path = req.url.split('?')[0]
    if (!path.startsWith('/') || desktopOnly.test(path)) return res.writeHead(404).end()
    if (links.has(path) && ['GET', 'HEAD'].includes(req.method)) {
      return res.writeHead(302, { Location: links.get(path) }).end()
    }
    app(req, res)
  })
  const close = () => closing ??= (async () => {
    if (server.listening) {
      const stopped = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await stopped
    }
    try { await portal?.close() } finally {
      try { await container?.close() } finally { await db?.close() }
    }
  })()
  try {
    server.listen(port, '127.0.0.1')
    await once(server, 'listening')
    host = 'localhost:' + server.address().port
    const origin = 'http://' + host
    db = await createDb()
    const { installation, bindings, seed } = demoFixture(db)
    await seed(password,{emptyQueue})
    await seedPositions(db,team,dispatch,{emptyQueue})
    if (!imagePolicy) await disableDemoImages(db)
    // Finish inserting synthetic samples before the dispatch loop reads its first snapshot.
    if (prepareSample) await prepareSample(db.pool)
    if(patients){
      await seedPatientDirectory(db)
      await seedPatientDay(db)
    }
    container = createAppContainer(db.restricted, undefined, installation, { ...bindings, origin, loopbackDemo: true, remind:onReminder??bindings.remind })
    let state = await container.health.startup.read()
    while (state.status === 'STARTING' && !state.retryAllowed) {
      await delay(500)
      state = await container.health.startup.read()
    }
    if (state.status !== 'READY') throw new Error('PostgreSQL chưa sẵn sàng')
    portal=localPortal(db,origin,container.catalog,bindings,container.demoEvents,legacyPolicy,periodPolicy,imagePolicy)
    const template=await readFile(resolve(assets,'index.html'),'utf8')
    if(!/^[a-f0-9-]{36}$/i.test(db.datasetId))throw new Error('Thiếu mã dữ liệu thử')
    const webIndex=template.replace('</head>',`<meta name="clinicflow-origin" content="${origin}"><meta name="clinicflow-dataset" content="${db.datasetId}"></head>`)
    app = createApp(container.health, {
      webIndex,
      assets, spaOrigin: origin, catalog: portal.router,
      onError: () => console.warn('Lỗi xử lý yêu cầu web cục bộ'),
    })
    return { origin, password, close }
  } catch (error) {
    await close()
    throw error
  }
}

if (import.meta.main) {
  const port = Number(process.env.CLINICFLOW_WEB_PORT ?? 5173)
  try {
    const team=process.argv.includes('--team')
    const dispatch=process.argv.includes('--dispatch')
    const patients=process.argv.includes('--patients')
    const local = await startLocalWeb({ port,team,dispatch,patients })
    const stop = () => local.close().catch(() => {
      console.error('Chưa dọn được dữ liệu thử. Kiểm tra PostgreSQL.')
      process.exitCode = 1
    })
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
    console.info('\nClinicFlow Web · Chỉ dùng dữ liệu giả')
    console.info(local.origin + '/login')
    console.info('Tài khoản thử   owner (Chủ phòng khám) · admin (Quản trị viên) · leader (Điều phối viên)')
    console.info('Vị trí thử     reception · dispatch · doctor · guide · guide2 · tech · tech2 · records')
    if(patients) console.info('Thử Bệnh nhân  1.200 hồ sơ · tìm Mẫu danh sách dài · WEB-LARGE-0026 có lịch sử')
    if(dispatch) console.info('Thử điều phối  dispatch (Phân thủ công, Gợi ý, Tự động) · proxy (không đổi chế độ) · 10 lượt, 4 chờ giường · doctor2 chọn Thực hiện thủ thuật')
    else if(team) console.info('Thử theo nhóm  tech bàn giao CF7-04 qua dispatch cho tech2 · CF7-06 đến 10 chờ phân · thêm tech3 và tech4')
    else console.info('Thử chồng pha  dispatch giao CF7-01 → doctor chọn Vai gáy và PKG_EC → dispatch phân → tech2 thực hiện')
    console.info('Mật khẩu chung cho lần chạy này   ' + local.password)
    console.info('Nhấn Ctrl+C để dừng web và xóa bộ dữ liệu thử của lần chạy này.\n')
  } catch (error) {
    console.error(error.code === 'EADDRINUSE'
      ? 'Cổng ' + port + ' đang bận. Dừng bản web trước hoặc đổi CLINICFLOW_WEB_PORT.'
      : 'Không khởi động được web. Kiểm tra Docker, .env và chạy lại npm run web. ' + (error.code ?? error.message))
    process.exitCode = 1
  }
}
