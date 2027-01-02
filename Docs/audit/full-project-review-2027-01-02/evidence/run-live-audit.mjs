// Run from the repository after npm run web:build. Never replace a historical audit snapshot.
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Client } from 'pg'
import { isolatedTrialDatabase } from '../../../../scripts/demo/trial-database.mjs'

if (import.meta.main) await runAudit({ uiOnly: process.argv.includes('--ui-only') })

export async function runAudit({ uiOnly = false, pgOnly = false } = {}) {
  await mkdir('tmp/oc07-audit', { recursive: true })
  const evidenceDir = await mkdtemp(resolve('tmp/oc07-audit/live-'))
  const shotsDir = join(evidenceDir, 'screenshots')
  await mkdir(shotsDir)
  console.log('Audit output', evidenceDir)
  const cluster = await isolatedTrialDatabase({ emptyCluster: true })
  const { user, password, port: pgPort } = cluster
  const database = 'clinicflow_test'
  async function query(port, dbName, sql, params = []) {
    const c = new Client({ host: '127.0.0.1', port, user, password, database: dbName })
    await c.connect()
    try {
      return (await c.query(sql, params)).rows
    } finally {
      await c.end()
    }
  }

  const qaResults = []
  function recordTC(tc) {
    qaResults.push(tc)
    console.log(`[${tc.status}] ${tc.id} - ${tc.title}`)
  }

  try {
    await query(pgPort, 'postgres', 'CREATE DATABASE clinicflow_test')
    await query(pgPort, database, 'CREATE EXTENSION btree_gist')
    await query(pgPort, database, 'CREATE EXTENSION pg_trgm')

    Object.assign(process.env, {
      NODE_ENV: 'test',
      CLINICFLOW_DB_HOST: '127.0.0.1',
      CLINICFLOW_DB_PORT: String(pgPort),
      CLINICFLOW_DB_NAME: database,
      CLINICFLOW_TEST_DB: database,
      CLINICFLOW_DB_USER: user,
      CLINICFLOW_DB_PASSWORD: password,
      CLINICFLOW_APP_SECRET: randomUUID() + randomUUID()
    })

    const { sandbox, disableDemoImages } = await import(pathToFileURL(resolve('scripts/demo/database.mjs')).href)
    const { base, workstation, migrateWorkstations } = await import(
      pathToFileURL(resolve('scripts/web-migrations.mjs')).href
    )
    const { startLocalWeb } = await import(pathToFileURL(resolve('scripts/web.mjs')).href)
    const { launchBrowser } = await import(pathToFileURL(resolve('scripts/demo/browser.mjs')).href)
    const { mayApproveResume } = await import(pathToFileURL(resolve('dist/backend/domain/clinical/web-flow.js')).href)

    // 2. Database Schema, Constraints & ACL Audit on current schema
    const schemaDb = await sandbox()
    {
      const migClient = await schemaDb.pool.connect()
      try {
        await migClient.query('BEGIN')
        await migrateWorkstations(migClient, schemaDb.role)
        await migClient.query('COMMIT')
      } catch (err) {
        await migClient.query('ROLLBACK')
        throw err
      } finally {
        migClient.release()
      }
    }
    await disableDemoImages(schemaDb)
    try {
      const schemaNameRow = (await schemaDb.pool.query('SELECT current_schema() AS s')).rows[0]
      const sName = schemaNameRow.s
      const tables = (
        await schemaDb.pool.query(
          `SELECT c.relname AS table_name,
                (SELECT count(*)::int FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS column_count
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = $1 AND c.relkind IN ('r','p')
         ORDER BY c.relname`,
          [sName]
        )
      ).rows

      const constraints = (
        await schemaDb.pool.query(
          `SELECT con.conname AS name, con.contype AS kind, rel.relname AS table_name, pg_get_constraintdef(con.oid) AS definition
         FROM pg_constraint con
         JOIN pg_class rel ON rel.oid = con.conrelid
         JOIN pg_namespace n ON n.oid = rel.relnamespace
         WHERE n.nspname = $1
         ORDER BY rel.relname, con.contype, con.conname`,
          [sName]
        )
      ).rows

      const indexes = (
        await schemaDb.pool.query(
          `SELECT tablename AS table_name, indexname AS index_name, indexdef AS definition
         FROM pg_indexes
         WHERE schemaname = $1
         ORDER BY tablename, indexname`,
          [sName]
        )
      ).rows

      const aclChecks = (
        await schemaDb.pool.query(
          `SELECT
           has_table_privilege($1, $2 || '.audit_logs', 'DELETE') AS runtime_can_delete_audit,
           has_table_privilege($1, $2 || '.audit_logs', 'UPDATE') AS runtime_can_update_audit,
           has_table_privilege($1, $2 || '.patient_identity_images', 'SELECT') AS runtime_can_read_images,
           has_table_privilege($1, $2 || '.patient_identity_images', 'INSERT') AS runtime_can_insert_images`,
          [schemaDb.role, sName]
        )
      ).rows[0]

      const byConstraintKind = constraints.reduce((acc, c) => {
        acc[c.kind] = (acc[c.kind] ?? 0) + 1
        return acc
      }, {})

      const dbAudit = {
        pgVersion: (await schemaDb.pool.query('SELECT version() AS v')).rows[0].v,
        migrationCount: base.length + workstation.length,
        physicalTableCount: tables.length,
        constraintSummary: {
          primaryKeys_p: byConstraintKind.p ?? 0,
          foreignKeys_f: byConstraintKind.f ?? 0,
          unique_u: byConstraintKind.u ?? 0,
          check_c: byConstraintKind.c ?? 0,
          exclusionGist_x: byConstraintKind.x ?? 0,
          total: constraints.length
        },
        indexCount: indexes.length,
        exclusionConstraints: constraints.filter((c) => c.kind === 'x'),
        aclVerification: aclChecks,
        tables
      }
      await writeFile(join(evidenceDir, 'db-schema-audit.json'), JSON.stringify(dbAudit, null, 2), 'utf8')
      console.log('DB Schema Audit saved:', dbAudit.physicalTableCount, 'tables,', constraints.length, 'constraints')

      recordTC({
        id: 'TC-DB-01',
        requirementId: 'SEC-03 / POS-17 / 5.14A / LAN-05',
        title:
          'Kiểm chứng các bảng vật lý, GiST Exclusion Constraints, bất biến Audit Log & khóa ACL bảng ảnh CCCD trên PG18',
        preconditions: 'Khởi tạo schema từ các migration SQL hiện hành + disableDemoImages (5.14A)',
        testData: `Schema cô lập ${sName}, role ${schemaDb.role}`,
        steps: 'Truy vấn pg_class, pg_constraint, pg_indexes và has_table_privilege cho runtime role',
        expectedResult:
          'Ít nhất 62 bảng, >=1 ràng buộc GiST exclusion chống trùng lịch, runtime role không có quyền UPDATE/DELETE audit_logs và không có quyền SELECT/INSERT patient_identity_images',
        actualResult: `${dbAudit.tables.length} bảng, ${dbAudit.constraintSummary.exclusionGist_x} GiST exclusion, delete_audit=${aclChecks.runtime_can_delete_audit}, update_audit=${aclChecks.runtime_can_update_audit}, read_images=${aclChecks.runtime_can_read_images}, insert_images=${aclChecks.runtime_can_insert_images}`,
        status:
          dbAudit.tables.length >= 62 &&
          dbAudit.constraintSummary.exclusionGist_x >= 1 &&
          !aclChecks.runtime_can_delete_audit &&
          !aclChecks.runtime_can_update_audit &&
          !aclChecks.runtime_can_read_images &&
          !aclChecks.runtime_can_insert_images
            ? 'VERIFIED PASS'
            : 'VERIFIED FAIL',
        severity: 'P0',
        evidence: 'db-schema-audit.json'
      })
      // 5. Test POS-14-S3: Self-approval prevention on paused machine
      const selfResumeAllowed = mayApproveResume(
        'acc-doc-1',
        'acc-doc-1',
        'emp-doc-1',
        'emp-doc-1',
        ['emp-doc-1'],
        true
      )
      const independentResumeAllowed = mayApproveResume(
        'acc-doc-1',
        'acc-doc-1',
        'emp-doc-1',
        'emp-tech-2',
        ['emp-tech-2'],
        true
      )
      recordTC({
        id: 'TC-CLIN-01',
        requirementId: 'POS-14-S3 / BR-079',
        title: 'Chặn người trực tiếp thực hiện/tham gia bước máy tự duyệt chạy tiếp sau tạm dừng',
        preconditions: 'Bước chạy máy đang tạm dừng chờ bác sĩ duyệt tiếp tục',
        testData:
          'Ca 1: Bác sĩ emp-doc-1 vừa là người thực hiện vừa bấm duyệt; Ca 2: KTV emp-tech-2 thực hiện, Bác sĩ emp-doc-1 duyệt',
        steps: 'Gọi mayApproveResume() cho cả 2 trường hợp',
        expectedResult: 'Ca 1 bị từ chối (false), Ca 2 được phép (true)',
        actualResult: `selfResumeAllowed=${selfResumeAllowed}, independentResumeAllowed=${independentResumeAllowed}`,
        status: selfResumeAllowed === false && independentResumeAllowed === true ? 'VERIFIED PASS' : 'VERIFIED FAIL',
        severity: 'P2',
        evidence: 'src/backend/domain/clinical/web-flow.ts:131-139'
      })
    } finally {
      await schemaDb.close()
    }

    if (!uiOnly) {
      // 6. Run 5 real PostgreSQL 18 Vitest integration suites against disposable PG18
      const vitestCli = resolve('node_modules/vitest/vitest.mjs')
      const pgSuites = [
        'tests/integration/oc07-web-access.test.ts',
        'tests/integration/scheduling-contention.test.ts',
        'tests/integration/execution-midnight.test.ts',
        'tests/integration/discharges.test.ts',
        'tests/integration/daily-executions.test.ts'
      ]
      const report = join(evidenceDir, 'vitest.json')
      const pgRun = spawnSync(
        process.execPath,
        [vitestCli, 'run', '--reporter=default', '--reporter=json', '--outputFile.json=' + report, ...pgSuites],
        {
          env: process.env,
          encoding: 'utf8',
          timeout: 1800000,
          maxBuffer: 8 * 1024 * 1024
        }
      )
      await writeFile(
        join(evidenceDir, 'pg18-integration-sample.log'),
        (pgRun.stdout || '') + '\n' + (pgRun.stderr || ''),
        'utf8'
      )
      console.log('Vitest PG18 sample exit:', pgRun.status)
      recordTC({
        id: 'TC-PG18-01',
        requirementId: 'LAN-03 / LAN-04 / DSP-06 / EXE-09 / POS-05 / RPT-02',
        title:
          'Chạy thực nghiệm 5 bộ tích hợp PostgreSQL 18 cốt lõi (Phân quyền Web, Tranh chấp giường đồng thời, Ca qua 00:00 nửa đêm, Ra viện & Báo cáo ngày)',
        preconditions: 'Cụm PostgreSQL 18.x thật khởi tạo độc lập với btree_gist & pg_trgm',
        testData: 'Dữ liệu giả cô lập theo từng test worker',
        steps: `vitest run ${pgSuites.join(' ')}`,
        expectedResult:
          'Tất cả test suites đạt 100% (exit code 0), không deadlock, không nhân đôi lượt/giường/báo cáo qua nửa đêm',
        actualResult: `Exit code = ${pgRun.status}. Chi tiết log lưu tại pg18-integration-sample.log`,
        status: pgRun.status === 0 ? 'VERIFIED PASS' : 'VERIFIED FAIL',
        severity: 'P0',
        evidence: 'pg18-integration-sample.log'
      })
      // Test through authenticated HTTP. Router internals and DOCTOR-only grants cannot establish reachability.
      const run = pgRun.status === 0 ? JSON.parse(await readFile(report, 'utf8')) : { testResults: [] }
      const cases = run.testResults.flatMap((file) => file.assertionResults)
      for (const [id, requirementId, title, required] of [
        ['TC-ARCH-01', 'LAN-03-S2/S3/S7', 'Phiên quản lý HTTPS trên trạm được duyệt', ['confines HTTPS management']],
        [
          'TC-RBAC-01',
          'W5A / POS-18-S4 / POS-26',
          'Tách quyền hoàn thiện và giao nhận theo vị trí',
          ['4.41 locks the exact backlog', 'W9 and period delivery enforce']
        ]
      ]) {
        const matches = required.map((label) => cases.find((test) => test.fullName.includes(label)))
        recordTC({
          id,
          requirementId,
          title,
          actualResult: matches.map((test) => test?.status ?? 'not run').join(', '),
          status: matches.every((test) => test?.status === 'passed') ? 'VERIFIED PASS' : 'VERIFIED FAIL',
          severity: 'P1',
          evidence: 'vitest.json'
        })
      }
    }

    if (!pgOnly) {
      // 7. Boot Live Local Web App & Run 7-Viewport Playwright UI Audit + Live Session Probes
      const webPass = randomUUID() + 'Aa1!'
      const localWeb = await startLocalWeb({ port: 0, dispatch: true, patients: false, password: webPass })
      console.log('Started live ClinicFlow Web at', localWeb.origin)

      const browser = await launchBrowser()
      const uiMetrics = []
      const viewports = [
        [320, 680],
        [390, 844],
        [768, 1024],
        [1024, 768],
        [1366, 768],
        [1440, 900],
        [1920, 1080]
      ]

      async function measureScreen(page, screenKey, roleName) {
        for (const [w, h] of viewports) {
          await page.setViewportSize({ width: w, height: h })
          await page.waitForTimeout(100)
          const shotName = `${screenKey}-${w}x${h}.png`
          await page.screenshot({ animations: 'disabled', path: join(shotsDir, shotName) })
          const m = await page.evaluate(() => {
            const doc = document.documentElement
            const body = document.body
            const horizontalOverflowPx = Math.max(0, doc.scrollWidth - doc.clientWidth)
            const controls = [
              ...document.querySelectorAll('button, a[href], input, select, [role="button"], [role="tab"]')
            ].filter((el) => {
              const st = getComputedStyle(el)
              const r = el.getBoundingClientRect()
              return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0
            })
            const buttons = controls.filter((el) => el.tagName === 'BUTTON' || el.getAttribute('role') === 'button')
            const undersized44 = controls.filter((el) => {
              const r = el.getBoundingClientRect()
              return r.width < 44 || r.height < 44
            })
            const leftAccents = [...document.querySelectorAll('*')].filter((el) => {
              const st = getComputedStyle(el)
              const bw = parseFloat(st.borderLeftWidth || '0')
              const bt = parseFloat(st.borderTopWidth || '0')
              return bw >= 3 && bt <= 1 && st.borderLeftStyle === 'solid'
            }).length
            const text = (body.innerText || '').trim()
            const words = text ? text.split(/\s+/).length : 0
            return {
              horizontalOverflowPx,
              coarsePointer: matchMedia('(pointer: coarse)').matches,
              interactiveCount: controls.length,
              visibleButtonCount: buttons.length,
              undersizedUnder44Count: undersized44.length,
              undersizedControls: undersized44.map((el) => {
                const r = el.getBoundingClientRect()
                return {
                  element: el.localName,
                  style: el.getAttribute('class'),
                  parentStyle: el.parentElement?.getAttribute('class'),
                  width: Math.round(r.width),
                  height: Math.round(r.height)
                }
              }),
              wordCount: words,
              scrollHeightRatio: Number((doc.scrollHeight / Math.max(1, window.innerHeight)).toFixed(2)),
              leftBorderAccentCount: leftAccents
            }
          })
          uiMetrics.push({
            screenKey,
            role: roleName,
            viewport: `${w}x${h}`,
            width: w,
            height: h,
            screenshot: `screenshots/${shotName}`,
            ...m
          })
        }
      }

      async function loginAndCapture(username, roleLabel, screens) {
        const ctx = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          hasTouch: process.argv.includes('--touch')
        })
        const page = await ctx.newPage()
        try {
          await page.goto(localWeb.origin + '/login', { waitUntil: 'domcontentloaded' })
          await page.waitForTimeout(300)
          if (username === '__anonymous__') {
            await measureScreen(page, '01-login', 'Anonymous')
            return
          }
          await page
            .locator('input[autocomplete="username"], input[name="username"], input[type="text"]')
            .first()
            .fill(username)
          await page.locator('input[type="password"]').first().fill(webPass)
          await page.locator('button[type="submit"]').first().click()
          if (username === 'doctor') {
            await page.getByRole('button', { name: 'Chọn Bàn khám', exact: true }).click()
          }
          await page.waitForFunction(() => location.pathname !== '/login', null, { timeout: 15000 })
          await page.waitForTimeout(1000)
          for (const sc of screens) {
            if (sc.path) {
              await page.goto(localWeb.origin + sc.path, { waitUntil: 'domcontentloaded' })
              await page.waitForTimeout(900)
            }
            if (username === 'doctor') {
              await page.getByRole('button', { name: 'Cập nhật danh sách' }).waitFor()
              const me = await page.request.get(localWeb.origin + '/api/v1/auth/me')
              if (!me.ok() || (await me.json()).position !== 'DOCTOR') throw Error('Bàn khám chưa mở đúng vị trí')
            }
            await measureScreen(page, sc.key, roleLabel)
          }
          if (username === 'owner') {
            const viewerMismatchStatus = await page.evaluate(async () => {
              const res = await fetch('/api/v1/reports/kpis', {
                headers: { 'X-ClinicFlow-Viewer': '00000000-0000-0000-0000-000000000000' }
              })
              return res.status
            })
            recordTC({
              id: 'TC-SEC-02',
              requirementId: 'LAN-03-S3 / POS-18-S4 / SEC-02',
              title: 'Chặn rò rỉ dữ liệu liên tab khi cookie đổi sang người dùng khác (X-ClinicFlow-Viewer mismatch)',
              preconditions: 'Tab trình duyệt đang giữ phiên owner hợp lệ',
              testData: 'Gửi GET /api/v1/reports/kpis kèm X-ClinicFlow-Viewer không khớp subject hiện tại',
              steps: 'Gọi fetch /api/v1/reports/kpis với X-ClinicFlow-Viewer giả định của tab cũ',
              expectedResult: 'Server từ chối 401 UNAUTHENTICATED thay vì trả dữ liệu theo cookie mới',
              actualResult: `HTTP status = ${viewerMismatchStatus}`,
              status: viewerMismatchStatus === 401 ? 'VERIFIED PASS' : 'VERIFIED FAIL',
              severity: 'P0',
              evidence: 'src/backend/presentation/routers/web-access.ts:159-163, evidence/live-qa-results.json'
            })
          }
          if (username === 'reception') {
            const logoutCheck = await page.evaluate(async () => {
              const dataset = document.querySelector('meta[name="clinicflow-dataset"]')?.getAttribute('content') || ''
              const beforeStatus = (await fetch('/api/v1/worklist')).status
              const me = await (await fetch('/api/v1/auth/me')).json()
              const noCsrfLogoutStatus = (
                await fetch('/api/v1/auth/logout', {
                  method: 'POST',
                  headers: { 'X-ClinicFlow-Protocol': '1', 'X-ClinicFlow-Dataset': dataset }
                })
              ).status
              const validLogoutStatus = (
                await fetch('/api/v1/auth/logout', {
                  method: 'POST',
                  headers: {
                    'X-CSRF-Token': me.csrfToken || '',
                    'X-ClinicFlow-Protocol': '1',
                    'X-ClinicFlow-Dataset': dataset
                  }
                })
              ).status
              const afterStatus = (await fetch('/api/v1/worklist')).status
              return { beforeStatus, noCsrfLogoutStatus, validLogoutStatus, afterStatus }
            })
            recordTC({
              id: 'TC-SEC-01',
              requirementId: 'LAN-03-S2 / POS-14-S1 / SEC-01',
              title:
                'Bảo vệ CSRF + ràng buộc Dataset và cô lập phiên tức thời sau POST /api/v1/auth/logout trên trình duyệt dùng chung',
              preconditions: 'Tài khoản reception đang có phiên hoạt động hợp lệ (GET /worklist = 200)',
              testData: 'Tài khoản reception trên trình duyệt Chromium',
              steps:
                'GET /api/v1/worklist -> thử POST /auth/logout thiếu CSRF (kỳ vọng 403) -> POST /auth/logout đủ X-CSRF-Token + X-ClinicFlow-Dataset + X-ClinicFlow-Protocol (kỳ vọng 204) -> GET /api/v1/worklist (kỳ vọng 401)',
              expectedResult:
                'Trước logout = 200, thiếu CSRF = 403, đủ CSRF+Dataset = 204, ngay sau logout = 401 UNAUTHENTICATED',
              actualResult: `before=${logoutCheck.beforeStatus}, noCsrf=${logoutCheck.noCsrfLogoutStatus}, logout=${logoutCheck.validLogoutStatus}, after=${logoutCheck.afterStatus}`,
              status:
                logoutCheck.beforeStatus === 200 &&
                logoutCheck.noCsrfLogoutStatus === 403 &&
                logoutCheck.validLogoutStatus === 204 &&
                logoutCheck.afterStatus === 401
                  ? 'VERIFIED PASS'
                  : 'VERIFIED FAIL',
              severity: 'P0',
              evidence: 'live-qa-results.json'
            })
          }
        } finally {
          await ctx.close()
        }
      }

      try {
        await loginAndCapture('__anonymous__', 'Anonymous', [])
        await loginAndCapture('reception', 'RECEPTION (Tiếp nhận)', [
          { key: '02-reception-worklist', path: '/worklist' }
        ])
        await loginAndCapture('dispatch', 'DISPATCH (Điều phối vị trí)', [
          { key: '03-dispatch-worklist', path: '/worklist' }
        ])
        await loginAndCapture('doctor', 'DOCTOR (Bàn khám Bác sĩ)', [{ key: '04-doctor-worklist', path: '/worklist' }])
        await loginAndCapture('guide', 'GUIDE (Hướng dẫn)', [{ key: '05-guide-worklist', path: '/worklist' }])
        await loginAndCapture('tech', 'TECHNICIAN (Kỹ thuật viên)', [
          { key: '06-technician-worklist', path: '/worklist' }
        ])
        await loginAndCapture('records', 'RECORDS (Hồ sơ)', [{ key: '07-records-worklist', path: '/worklist' }])
        await loginAndCapture('owner', 'OWNER (Chủ phòng khám)', [
          { key: '08-owner-board', path: '/board' },
          { key: '09-owner-reports-kpis', path: '/reports/kpis' },
          { key: '10-owner-catalog-conditions', path: '/catalog?tab=conditions' },
          { key: '11-owner-system-users', path: '/users' },
          { key: '12-owner-reports-services', path: '/reports/services' }
        ])
      } finally {
        await browser.close()
        await localWeb.close()
      }

      await writeFile(join(evidenceDir, 'ui-viewport-metrics.json'), JSON.stringify(uiMetrics, null, 2), 'utf8')
      const overflowCases = uiMetrics.filter((m) => m.horizontalOverflowPx > 0)
      const shortTargets = uiMetrics.filter((m) => (m.coarsePointer || m.width <= 1024) && m.undersizedUnder44Count)
      recordTC({
        id: 'TC-UI-01',
        requirementId: 'ARC-09 / Section 2 Agent 08 (7 Viewports)',
        title: 'Kiểm toán trực tiếp 12 màn hình × 7 khung nhìn bắt buộc (84 ảnh chụp thật từ 320×680 đến 1920×1080)',
        preconditions:
          'Ứng dụng ClinicFlow Web chạy trực tiếp trên PostgreSQL 18 tạm với dữ liệu giả 10 lượt điều phối',
        testData: '84 khung đo DOM (320×680, 390×844, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080)',
        steps:
          'Đăng nhập đủ 6 vị trí vận hành + Owner quản trị (gồm cả Giá trị dịch vụ 1.17A), chụp 84 ảnh PNG và đo tràn ngang, số nút, vùng chạm <44px, gạch cạnh trái',
        expectedResult:
          '0 màn hình tràn ngang cấp tài liệu, ghi nhận đầy đủ mật độ nút và vùng chạm <44×44px để tối ưu UX',
        actualResult: `Đã chụp ${uiMetrics.length} ảnh PNG. Khung cảm ứng hoặc rộng tối đa 1024px có mục dưới 44px = ${shortTargets.length}. Khung tràn ngang = ${overflowCases.length}${
          overflowCases.length
            ? ' (' +
              overflowCases
                .map((o) => o.screenKey + '@' + o.viewport + ':' + o.horizontalOverflowPx + 'px')
                .join(', ') +
              ')'
            : ''
        }`,
        status:
          uiMetrics.length === 12 * viewports.length && overflowCases.length === 0 && shortTargets.length === 0
            ? 'VERIFIED PASS'
            : 'PARTIALLY VERIFIED',
        severity: 'P2',
        evidence: 'ui-viewport-metrics.json, screenshots/'
      })

      console.log('LIVE AUDIT VERIFICATION COMPLETE. Total screenshots:', uiMetrics.length)
    }
    await writeFile(join(evidenceDir, 'live-qa-results.json'), JSON.stringify(qaResults, null, 2), 'utf8')
    if (qaResults.some((tc) => tc.status !== 'VERIFIED PASS')) process.exitCode = 1
  } finally {
    await cluster.close()
  }
}
