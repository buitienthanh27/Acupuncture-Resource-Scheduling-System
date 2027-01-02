/* global document:readonly, getComputedStyle:readonly, window:readonly */
// Browser globals used inside Playwright page callbacks.
import assert from 'node:assert/strict'
import { inspectSummary } from './demo/visit-summary.mjs'
import { capture } from './demo/workspace-readiness.mjs'
import { startLocalWeb } from './web.mjs'
import { sandbox } from './demo/database.mjs'
import { captureSizes, launchBrowser, mobileStation, showStation } from './demo/browser.mjs'
const draftHandoff = process.argv.includes('--draft-handoff')
const templateScope = process.argv.includes('--template-scope')
const unbundledOrder = process.argv.includes('--unbundled-order')
const categoryReview = process.argv.includes('--category-review')
const changeCategory = process.argv.includes('--change-category')
const denyCategory = process.argv.includes('--deny-category')
const unknownCategory = process.argv.includes('--unknown-category')
const jointReview = process.argv.includes('--joint-review')
const splitReview = process.argv.includes('--split-review')
const reviewPreview = process.argv.includes('--review-preview')
const reviewDeparture = process.argv.includes('--review-departure')
const policyMode = process.argv.find((a) => a.startsWith('--policy-mode='))?.split('=')[1]
const verifyOrder = process.argv.includes('--verify-order')
const overrun = process.argv.includes('--overrun')
const overrunPreview = process.argv.includes('--overrun-preview')
const courseTracking = process.argv.includes('--course-tracking')
const retirePairInCatalog = process.argv.includes('--insert-rule-ui')
const changedInsertion =
  retirePairInCatalog || process.argv.includes('--insert-handoff') || process.argv.includes('--insert-rule')
const selfResume = process.argv.includes('--self-resume')
const combinedDischarge = process.argv.includes('--combined-discharge')
const dischargeDesk = process.argv.includes('--discharge-desk')
const sharedExit = process.argv.includes('--shared-exit')
const proxyCompletion = process.argv.includes('--proxy-completion')
const recordRecheck = process.argv.includes('--record-recheck')
if (
  (process.argv.includes('--delivery-grants') || process.argv.includes('--period-review')) &&
  (!recordRecheck || !process.argv.includes('--midnight'))
) {
  throw Error('Kiểm giao nhận theo kỳ cần cả --record-recheck và --midnight')
}
const deliveryGrants = recordRecheck && process.argv.includes('--delivery-grants')
const periodReview =
  recordRecheck && (deliveryGrants || process.argv.includes('--period-review'))
    ? (await import('./demo/period-review.mjs')).periodReview()
    : undefined
const workspaceUX = process.argv.includes('--workspace-ux')
const bookDraft = process.argv.includes('--book-draft')
if (process.argv.includes('--late-draft') && !process.argv.includes('--book-reassign'))
  throw Error('Kiểm lệnh gửi muộn cần --book-reassign')
if (
  process.argv.includes('--book-reassign') &&
  (!bookDraft || process.argv.includes('--switch-drafts') || process.argv.includes('--draft-switch-race'))
)
  throw Error('Kiểm giao lại cần --book-draft và chạy riêng với kịch bản đổi cấu hình')
const workspaceReadiness = process.argv.includes('--workspace-readiness')
const touchDispatch = workspaceReadiness && process.argv.includes('--touch-dispatch')
const interruptWorkspace = process.argv.includes('--interrupt-workspace')
const recordCheck = process.argv.includes('--record-check')
const paperClosure = process.argv.includes('--paper-closure')
const summaryReview = process.argv.includes('--summary')
const fieldRace = process.argv.includes('--field-race')
let fixture, recordPolicy
const demo = await startLocalWeb({
  port: Number(process.env.CLINICFLOW_SMOKE_PORT ?? 0),
  patients: reviewPreview,
  team: workspaceReadiness,
  periodPolicy: deliveryGrants ? undefined : periodReview?.policy,
  legacyPolicy: recordRecheck && !deliveryGrants ? async (...args) => recordPolicy?.(...args) ?? null : undefined,
  ...(process.argv.includes('--recovery') ||
  fieldRace ||
  summaryReview ||
  templateScope ||
  unbundledOrder ||
  draftHandoff ||
  categoryReview ||
  verifyOrder ||
  overrun ||
  courseTracking ||
  selfResume ||
  changedInsertion ||
  combinedDischarge ||
  dischargeDesk ||
  sharedExit ||
  proxyCompletion ||
  recordCheck ||
  paperClosure ||
  recordRecheck ||
  workspaceUX ||
  bookDraft ||
  workspaceReadiness ||
  interruptWorkspace
    ? {
        createDb: async () => {
          fixture = await sandbox()
          return fixture
        }
      }
    : {})
})
let browser, mobile
clinicalSmoke: try {
  let dualEmployee
  if (selfResume || changedInsertion) {
    const { seedDualClinician } = await import('./demo/self-resume.mjs')
    dualEmployee = await seedDualClinician(fixture)
    if (changedInsertion)
      await fixture.pool.query(
        "UPDATE employees SET accepts_treatment=(code='CF7-T2') WHERE code IN ('CF7-T2','CF7-D1')"
      )
  }
  if (unbundledOrder) {
    await fixture.pool.query(`
      INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
        SELECT uuidv4(),g.id,1,'{}',2,'Mẫu dữ liệu giả',u.id
        FROM condition_groups g CROSS JOIN users u WHERE g.name='Cổ' AND u.username='owner';
      INSERT INTO condition_template_items(template_id,item_order,procedure_version_id)
        SELECT t.id,CASE WHEN p.code='MASSAGE' THEN 1 ELSE 2 END,v.id FROM condition_templates t
        JOIN condition_groups g ON g.id=t.group_id
        CROSS JOIN procedures p JOIN procedure_versions v ON v.procedure_id=p.id
        WHERE g.name='Cổ' AND v.status='ACTIVE' AND p.code IN ('MASSAGE','MOXIBUSTION');
    `)
  }
  if (verifyOrder || overrun) {
    const { seedVerification } = await import('./demo/order-verification.mjs')
    await seedVerification(fixture)
  }
  if (categoryReview && (denyCategory || jointReview || splitReview || policyMode)) {
    const actions = ['READ_DETAIL', 'START_EXAM', 'SIGN_ORDER', 'MEASURE']
    if (jointReview || splitReview || policyMode) actions.push('REVIEW_CATEGORY', 'FINISH_PENDING')
    if (jointReview || policyMode) actions.push('REVIEW_DIAGNOSIS')
    await fixture.pool.query(
      `WITH restricted AS (
      INSERT INTO position_templates (name,position,actions)
      VALUES ('Quyền ký thử nghiệm','DOCTOR',$1) RETURNING id
    )
    UPDATE user_positions p SET template_id=restricted.id FROM restricted,users u
    WHERE u.id=p.user_id AND u.username='doctor' AND p.position='DOCTOR'`,
      [actions]
    )
  }
  async function publishMode(mode) {
    await fixture.pool.query(
      `
      WITH prior AS(UPDATE scheduling_policies SET ended_at=now(),is_active=false WHERE is_active RETURNING *),
      policy AS (
        INSERT INTO scheduling_policies SELECT (jsonb_populate_record(NULL::scheduling_policies,to_jsonb(prior)||
          jsonb_build_object('id',uuidv4(),'version_no',version_no+1,'ended_at',NULL,'is_active',true,
            'approved_at',now(),'clinical_limit_mode',$1::text))).* FROM prior RETURNING id)
      UPDATE clinic_operational_state SET config_version=config_version+1,board_revision=board_revision+1
      WHERE EXISTS(SELECT FROM policy)`,
      [mode]
    )
  }
  if (policyMode) await publishMode(policyMode)
  if (splitReview) {
    await fixture.pool.query(`
      INSERT INTO employees(id,code,full_name,job_title,can_examine,can_treat_on_bed,duty_status)
        VALUES(uuidv4(),'CF7-D3','Bác sĩ mẫu C','Bác sĩ',true,false,'ON_DUTY');
      INSERT INTO users(id,username,display_name,password_hash,employee_id,must_change_password)
        SELECT uuidv4(),'doctor3',e.full_name,o.password_hash,e.id,false FROM employees e CROSS JOIN users o
        WHERE e.code='CF7-D3' AND o.username='owner';
      INSERT INTO user_positions(user_id,position,employee_id,medical_staff,permissions,granted_by)
        SELECT u.id,'DOCTOR',u.employee_id,true,'{}',o.id FROM users u CROSS JOIN users o
        WHERE u.username='doctor3' AND o.username='owner';
      WITH permission AS (
        INSERT INTO position_templates(name,position,actions) VALUES
          ('Rà mã thử nghiệm','DOCTOR',ARRAY['READ_DETAIL','REVIEW_DIAGNOSIS']) RETURNING id
      )
      UPDATE user_positions p SET template_id=permission.id FROM permission,users u
      WHERE p.position='DOCTOR' AND p.user_id=u.id AND u.username IN ('doctor2','doctor3');
    `)
  }
  browser = await launchBrowser()
  mobile = await mobileStation(browser)
  const station = async (i) => {
    const origin = demo.origin
    const phone = i === 2 ? mobile : undefined
    const profile = await (phone?.browser ?? browser).newContext(
      i === 2
        ? { ...phone?.options, hasTouch: true, reducedMotion: 'reduce' }
        : {
            hasTouch: paperClosure || (touchDispatch && i === 1) || (unbundledOrder && i === 0)
          }
    )
    const page = await profile.newPage()
    page.setDefaultTimeout(12000)
    if (!phone) await page.setViewportSize(i ? { width: 1024, height: 768 } : { width: 1440, height: 900 })
    const request = profile.request
    const get = (path) => request.get(origin + '/api/v1/' + path)
    const post = (path, data, csrfToken = '', from = origin) =>
      request.post(origin + '/api/v1/auth/' + path, {
        headers: { Origin: from, 'X-CSRF-Token': csrfToken },
        data
      })
    async function login(username, position) {
      await showStation(page)
      await page.goto(origin + '/login')
      await page.locator('[name=username]').fill(username)
      await page.locator('[name=password]').fill(demo.password)
      const [response] = await Promise.all([
        page.waitForResponse((r) => r.url() === origin + '/api/v1/worklist'),
        page
          .getByRole('button', { name: 'Đăng nhập', exact: true })
          .click()
          .then(async () => {
            if (username === 'doctor')
              await page
                .getByRole('button', {
                  name: position === 'TECHNICIAN' ? 'Chọn Thực hiện thủ thuật' : 'Chọn Bàn khám'
                })
                .click()
          })
      ])
      assert.equal(response.status(), 200)
      assert.match(response.headers()['cache-control'], /no-store/)
      const result = await response.json()
      assert.equal(result.position, position)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
      assert.equal((await (await get('auth/me')).json()).position, position)
      assert.doesNotMatch(JSON.stringify(result), /email|phone|diagnosis|assignee|actorId|token|amount|password/i)
      await page.waitForURL(origin + '/worklist')
      await page.locator('h1').waitFor()
      return result.items
    }
    assert.equal((await get('worklist')).status(), 401)
    return { get, post, login, page, origin, request }
  }
  const [originalDoctor, b, c] = await Promise.all([0, 1, 2].map(station))
  let a = originalDoctor
  const sequential = process.argv.includes('--sequential')
  const multiOrder = process.argv.includes('--multi-order')
  const recovery = draftHandoff || process.argv.includes('--recovery')
  const errors = []
  for (const { page } of [a, b, c]) {
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.on('response', async (r) => {
      if (r.status() >= 400 && r.request().method() === 'POST') {
        const err = await r.json().catch(() => ({}))
        if (sequential && err.error?.code === 'STALE_REVISION') return
        if (draftHandoff && err.error?.code === 'WORK_NOT_FOUND') return
        if (workspaceReadiness && err.error?.code === 'NO_EXAM_PAIR') return
        if (sharedExit && r.status() === 401 && new URL(r.url()).pathname === '/api/v1/auth/logout') return
        if (periodReview && r.status() === 403 && new URL(r.url()).pathname === '/api/v1/record-periods/list') return
        console.error('Lỗi khi ghi', r.status(), new URL(r.url()).pathname, err.code ?? err.error?.code)
      }
    })
  }
  const button = (x, name) => x.page.getByRole('button', { name, exact: typeof name === 'string' })
  const click = async (x, name) => {
    await showStation(x.page)
    await button(x, name).click()
  }
  const confirm = async (x, name) => {
    await showStation(x.page)
    await x.page.getByRole('alertdialog').getByRole('button', { name, exact: true }).click()
  }
  async function layout(x, file) {
    if (process.env.CLINICFLOW_SHOTS) await x.page.locator('[data-toast-stack]').waitFor({ state: 'hidden' })
    const previous = x.page.viewportSize()
    for (const [width, height] of captureSizes(previous, mobile)) {
      await x.page.setViewportSize({ width, height })
      await x.page.evaluate(() => document.fonts.ready.then(() => undefined))
      if (file === 'roi-may-da-ghi' || file === 'roi-may-chua-ghi') {
        const gap = await x.page.getByText(/^Mã đối chiếu [A-F0-9]{8}$/).evaluate((code) => {
          const title = code.parentElement.querySelector('strong')
          return code.getBoundingClientRect().top - title.getBoundingClientRect().bottom
        })
        assert.ok(gap > 0, 'Mã đối chiếu cần nằm dưới trạng thái tại ' + width + ' px')
      }
      if (file === 'dispatch' && width >= 1024) {
        const beds = x.page.locator('button[data-state][aria-current]').filter({ hasText: /G\d{2}/ })
        assert.equal(await beds.count(), 9)
        const hidden = await beds.evaluateAll((nodes) =>
          nodes
            .filter((node) => {
              const box = node.getBoundingClientRect()
              return !node.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 3))
            })
            .map((node) => node.querySelector('strong')?.textContent)
        )
        assert.deepEqual(hidden, [], file + ' ' + width + ' giường bị che')
      }
      assert.deepEqual(
        await x.page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll('main,main section')]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => [e.tagName, e.clientWidth, e.scrollWidth])
        ),
        [],
        file + ' ' + width
      )
      if (process.env.CLINICFLOW_SHOTS)
        await x.page.screenshot({
          animations: 'disabled',
          path: process.env.CLINICFLOW_SHOTS + '/' + file + width + '.png'
        })
    }
    await x.page.setViewportSize(previous)
  }
  if (recordCheck) {
    const { exerciseRecordCheck } = await import('./demo/record-check.mjs')
    await exerciseRecordCheck({
      browser,
      demo,
      doctor: a,
      dispatch: b,
      records: c,
      station,
      fixture,
      click,
      button,
      confirm,
      layout
    })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (recordRecheck) {
    const { exerciseRecordRecheck, configureDelivery } = await import('./demo/record-recheck.mjs')
    if (deliveryGrants) await configureDelivery(browser, demo)
    await exerciseRecordRecheck({
      writer: b,
      password: demo.password,
      checker: a,
      receiver: c,
      fixture,
      click,
      button,
      confirm,
      layout,
      periodReview,
      deliveryGrants,
      setPolicy: (policy) => {
        recordPolicy = policy
      }
    })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (combinedDischarge) {
    const { reviewCombinedRecords, reviewReceptionHistory } = await import('./demo/records.mjs')
    await reviewCombinedRecords({ checker: a, receiver: c, fixture, click, button, confirm, layout })
    const { reviewDischargeDesk } = await import('./demo/discharge-desk.mjs')
    await reviewDischargeDesk({ desk: b, restricted: a, password: demo.password, fixture, click, layout })
    await reviewReceptionHistory({ front: await station(2), fixture, layout })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (paperClosure) {
    const { exercisePaperClosure } = await import('./demo/paper-closure.mjs')
    await exercisePaperClosure({ doctor: a, dispatch: b, records: c, station, fixture, click, button, confirm, layout })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (workspaceUX) {
    const { checkReception } = await import('./demo/workspace-ux.mjs')
    await checkReception({ station, button, errors, demo })
  }
  const [jobs] = await Promise.all([
    a.login('doctor', 'DOCTOR'),
    b.login('dispatch', 'DISPATCH'),
    c.login(selfResume ? 'doctor' : 'tech2', 'TECHNICIAN')
  ])
  const id = jobs.find((j) => j.patientCode === 'CF7-01').visitId
  const write = async (x, state, command, key = crypto.randomUUID()) => {
    const auth = await (await x.get('auth/me')).json()
    const path = ['SIGN_ORDER', 'REUSE_ORDER'].includes(command.action)
      ? 'visits/' + command.visitId + '/confirm-order'
      : command.action === 'ASSIGN_EXAM'
        ? 'visits/' + command.visitId + '/assign-examiner'
        : 'flow'
    return x.request.post(x.origin + '/api/v1/' + path, {
      headers: { Origin: x.origin, 'X-CSRF-Token': auth.csrfToken, 'Idempotency-Key': key },
      data: { expectedRecoveryEpoch: state.epoch, expectedConfigVersion: state.configVersion, command }
    })
  }
  const board = async () => await (await b.get('flow')).json()
  const read = async (x) => await (await x.get('flow/' + id)).json()
  if (proxyCompletion) {
    const { exerciseProxyCompletion } = await import('./demo/proxy-completion.mjs')
    await exerciseProxyCompletion({ fixture, station, b, write, layout })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (courseTracking) {
    const { exerciseCourseTracking } = await import('./demo/course-tracking.mjs')
    await exerciseCourseTracking({ fixture, station, browser, b, demo, layout })
    break clinicalSmoke
  }
  if (overrun) {
    const { exerciseOverrun } = await import('./demo/overrun.mjs')
    await exerciseOverrun({
      fixture,
      station,
      b,
      board,
      write,
      click,
      confirm,
      button,
      layout,
      preview: overrunPreview
    })
    if (overrunPreview) {
      await browser.close()
      browser = undefined
      console.info('ClinicFlow Web · ' + demo.origin + '/login · Dữ liệu giả')
      console.info('BN-001 đang chờ xác nhận vượt 11/10. reception xem tại quầy · dispatch xác nhận trên Bảng.')
      console.info('Mật khẩu demo: ' + demo.password)
      await new Promise((resolve) => {
        process.once('SIGINT', resolve)
        process.once('SIGTERM', resolve)
      })
    }
    break clinicalSmoke
  }
  if (verifyOrder) {
    const { exerciseVerification } = await import('./demo/order-verification.mjs')
    await exerciseVerification({ fixture, station, a, b, board, write, click, confirm, button, layout })
    break clinicalSmoke
  }
  assert.equal(await button(b, /^Chờ phân giường/).getAttribute('aria-pressed'), 'true')
  for (const group of [/^Chờ xác minh/, /^Chờ đo/, /^Đã giữ giường/, /^Chờ khám/]) await click(b, group)
  const patient = (x) =>
    x.page
      .getByRole('region')
      .getByRole('button', { name: /CF7-01/ })
      .first()
  await patient(b).click()
  await patient(a).click()
  if (workspaceReadiness && !bookDraft) {
    const { checkExamPair } = await import('./demo/workspace-readiness.mjs')
    await checkExamPair({ b, board, button, fixture, id })
  }
  await showStation(b.page)
  if (bookDraft) await capture(b.page, '612-giao-kham', button(b, 'Giao khám'), /^Sơ đồ ·/)
  const [matched] = await Promise.all([
    b.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/assign-examiner')),
    touchDispatch ? button(b, 'Giao khám').tap() : button(b, 'Giao khám').click()
  ])
  assert.equal(matched.status(), 200, await matched.text())
  if (bookDraft) {
    const assigned = b.page.getByText(/^Đã giao · .* · /)
    await assigned.waitFor()
    await capture(b.page, '612-da-giao', assigned, /^Sơ đồ ·/)
  }
  await showStation(a.page)
  await button(a, 'Bắt đầu khám').waitFor()
  if (sequential) {
    const stale = await read(a)
    const original = (await board()).visits.find((v) => v.visitId === id).doctor
    const assign = async (value) => {
      const trigger = button(b, 'Đổi phân công')
      const prior = await trigger.elementHandle()
      await b.page.getByLabel('Bác sĩ khám').selectOption(value)
      await click(b, 'Đổi phân công')
      const [written] = await Promise.all([
        b.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/assign-examiner')),
        confirm(b, 'Đổi phân công')
      ])
      assert.equal(written.status(), 200, await written.text())
      await b.page.waitForFunction((element) => !element.isConnected, prior)
    }
    await assign({ label: 'Bác sĩ mẫu B' })
    await patient(a).waitFor({ state: 'hidden' })
    const denied = await write(a, stale, {
      action: 'START_EXAM',
      visitId: id,
      visitVersion: stale.visitVersion,
      examVersion: stale.examVersion
    })
    assert.ok([403, 404, 409, 422].includes(denied.status()))
    assert.notEqual((await board()).visits.find((v) => v.visitId === id).doctor, original)
    await assign(original)
    await patient(a).waitFor()
    if (!(await button(a, 'Xác nhận đã đo').isVisible())) await patient(a).click()
    console.info('OK · Đổi người trước khám, ẩn lượt cũ và từ chối bản cũ')
  }
  if (!workspaceReadiness) {
    const desk = fieldRace ? await station(0) : undefined
    let measurements = 0
    if (desk) {
      await desk.login('nurse', 'RECEPTION')
      desk.page.on('request', (req) => {
        if (req.method() === 'POST' && req.url().endsWith('/measurement')) measurements++
      })
      await desk.page.getByRole('searchbox', { name: 'Tìm bệnh nhân' }).fill('CF7-01')
      await click(desk, 'Mở lượt CF7-01')
      const panel = desk.page.getByRole('complementary', { name: 'Chi tiết lượt' })
      await panel.getByText('CF7-01', { exact: true }).first().waitFor()
      await panel.getByLabel('Tâm thu', { exact: true }).fill('112')
      await panel.getByLabel('Tâm trương', { exact: true }).fill('72')
      await layout(desk, 'quay-nhap-')
    }
    await click(a, 'Xác nhận đã đo')
    if (bookDraft) await capture(a.page, '612-do', a.page.getByRole('alertdialog'))
    const [measured] = await Promise.all([
      a.page.waitForResponse(
        (r) => r.url().endsWith('/visits/' + id + '/measurement') && r.request().method() === 'POST'
      ),
      confirm(a, 'Đã đo')
    ])
    assert.equal(measured.status(), 200)
    const seen = a.page.getByText('Đã xác nhận đo huyết áp', { exact: false }).first()
    await seen.waitFor()
    if (bookDraft || desk) {
      const stored = await fixture.pool.query(
        `SELECT v.bp_measured_at FROM visits v JOIN users u
        ON v.bp_actor_id=u.id AND v.bp_employee_id=u.employee_id WHERE v.id=$1 AND u.username='doctor'
        AND v.bp_systolic IS NULL AND v.bp_diastolic IS NULL`,
        [id]
      )
      assert.ok(stored.rows[0]?.bp_measured_at)
      if (bookDraft) await capture(a.page, '612-da-do', seen)
    }
    if (desk) {
      await showStation(desk.page)
      const panel = desk.page.getByRole('complementary', { name: 'Chi tiết lượt' })
      await panel.getByText('Đã đo huyết áp', { exact: true }).waitFor()
      assert.equal(await panel.getByLabel('Tâm thu', { exact: true }).count(), 0)
      assert.equal(await button(desk, 'Xác nhận đã đo').count(), 0)
      assert.equal(measurements, 0)
      await layout(desk, 'quay-da-do-')
      await layout(a, 'bac-si-da-do-')
      console.info(
        'OK · CF7-01 · Quầy nhập nháp, bác sĩ xác nhận không trị số. SSE gỡ biểu mẫu, 0 lệnh từ quầy, đúng người ghi trong PostgreSQL.'
      )
      break clinicalSmoke
    }
  }
  if (bookDraft) {
    const { prepareBook } = await import('./demo/book-draft.mjs')
    await prepareBook(fixture, id)
  }
  if (templateScope) {
    const { prepareTemplateScope } = await import('./demo/template-scopes.mjs')
    await prepareTemplateScope(fixture, id)
  }
  // Insert independent historical confirmations. Do not edit a signed order to age it.
  async function previousCategory(when, source) {
    return (
      await fixture.pool.query(
        `
      WITH prior AS (
        INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,
          intake_window_snapshot,checked_in_by_user_id,cancel_or_stop_reason)
        SELECT uuidv4(),v.patient_id,v.course_id,1,'LEFT_WAITING',to_timestamp($2::bigint/1000.0),
          '{"windowKey":"CATEGORY-BROWSER"}',v.checked_in_by_user_id,'SHIFT_CAPACITY_DEFERRED'
        FROM visits v WHERE v.id=$1 RETURNING id
      )
      INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id,clinical_review)
      SELECT uuidv4(),prior.id,(SELECT id FROM service_packages WHERE code='PKG_M'),'{}','[{"orderItemId":"test"}]',u.id,
        jsonb_build_object('primaryGroupId',g.id,'actor',u.id,'employeeId',u.employee_id,'source',$3::text,'at',$2::bigint)
      FROM prior CROSS JOIN users u CROSS JOIN condition_groups g WHERE u.username='doctor' AND g.name='Vai gáy'
      RETURNING id`,
        [id, when, source]
      )
    ).rows[0]?.id
  }
  if (categoryReview) {
    assert.ok(await previousCategory((await read(a)).now - 19 * 86400000, unknownCategory ? null : 'Sổ giả lập'))
    const [start] = await Promise.all([
      a.page.waitForResponse(
        (r) =>
          r.url() === a.origin + '/api/v1/flow' &&
          r.request().method() === 'POST' &&
          r.request().postDataJSON().command?.action === 'START_EXAM'
      ),
      click(a, 'Bắt đầu khám')
    ])
    assert.equal(start.status(), 200)
    const response = await a.get('flow/' + id)
    const detail = await response.json()
    assert.equal(response.status(), 200, detail.error?.code)
    assert.ok(detail.options, detail.state)
  } else await click(a, 'Bắt đầu khám')
  if (summaryReview) {
    await button(a, 'Nhập nhận định').press('Enter')
    assert.ok(await a.page.getByLabel('Nhận định của bác sĩ').evaluate((node) => node === document.activeElement))
  }
  await a.page.getByLabel('Nhận định của bác sĩ').fill('Khám thử tại bàn')
  let pendingExam
  if (recovery) {
    const total = a.page.getByLabel('Tổng số buổi')
    assert.equal(await total.inputValue(), '')
    if (process.env.CLINICFLOW_SHOTS) await capture(a.page, '93-exam-before', total)
    await click(a, 'Lưu kết quả và trả bàn')
    await confirm(a, 'Trả bàn')
    await a.page.getByLabel('Nhận định của bác sĩ').waitFor({ state: 'hidden' })
    assert.equal((await read(a)).state, 'PENDING_ORDER_DETAILS')
    assert.equal((await board()).visits.find((v) => v.visitId === id).bed, null)
    const exam = await fixture.pool.query('SELECT id,status FROM initial_examinations WHERE visit_id=$1', [id])
    assert.equal(exam.rowCount, 1)
    assert.equal(exam.rows[0].status, 'COMPLETED')
    pendingExam = exam.rows[0].id
    const holds = await fixture.pool.query(
      `SELECT resource_kind,upper(occupied_range)>work_ended_at AS buffered
      FROM resource_reservations WHERE initial_exam_id=$1 AND reservation_phase='ACTUAL' ORDER BY resource_kind`,
      [pendingExam]
    )
    assert.deepEqual(holds.rows, [
      { resource_kind: 'EXAM_DESK', buffered: true },
      { resource_kind: 'STAFF_DIRECT', buffered: true }
    ])
    const supplement = a.page.getByRole('heading', { name: 'Bổ sung chỉ định' })
    await supplement.waitFor()
    if (process.env.CLINICFLOW_SHOTS) await capture(a.page, '93-exam-after', supplement)
    console.info('OK · Trả bàn khám, chờ bổ sung, chưa giữ giường')
  }
  const { options } = await read(a)
  const group = a.page.getByLabel('Nhóm bệnh chính')
  await group.selectOption({ label: unbundledOrder ? 'Cổ' : 'Vai gáy' })
  if (templateScope) {
    const { checkTemplateScope } = await import('./demo/template-scopes.mjs')
    await checkTemplateScope({ a, button, click, confirm, fixture, id, read, write })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (unbundledOrder) {
    const template = options.templates.find((t) => t.groupId === options.primaryGroups.find((g) => g.name === 'Cổ').id)
    const desired = template.procedures.map((id) => options.methods.find((m) => m.id === id))
    assert.equal(desired.length, 2)
    assert.equal(
      options.packages.some((p) => p.procedureIds.join() === desired.map((m) => m.procedureId).join()),
      false
    )
    const diagnosis = a.page.getByLabel('Mã bệnh')
    await diagnosis.press('Enter')
    const search = a.page.getByRole('combobox', { name: 'Tìm trong danh sách' })
    await search.fill(options.diagnoses[0].code)
    await search.press('ArrowDown')
    await search.press('Enter')
    assert.equal(await diagnosis.inputValue(), options.diagnoses[0].id)
    await a.page.setViewportSize({ width: 390, height: 844 })
    await group.tap()
    await a.page.getByRole('listbox').getByRole('option', { name: /^Cổ/ }).tap()
    assert.equal(await group.inputValue(), template.groupId)
    await a.page.getByLabel('Căn cứ chỉ định').fill('Sổ khám mẫu')
    const fields = [
      ['Nhóm bệnh chính', 'Mã bệnh'],
      ['Gói điều trị', 'Tổng số buổi']
    ]
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
      [320, 680]
    ]) {
      await a.page.setViewportSize({ width, height })
      for (const [first, second] of fields) {
        const left = await a.page.getByLabel(first).boundingBox()
        const right = await a.page.getByLabel(second).boundingBox()
        assert.ok(left && right)
        assert.ok(Math.abs(left.height - right.height) <= 1, first + ' · khác chiều cao ở ' + width)
        if (width >= 1024) {
          assert.ok(
            Math.abs(left.y - right.y) <= 1 && left.x + left.width <= right.x,
            first + ' · lệch hàng ở ' + width
          )
        } else {
          assert.ok(
            Math.abs(left.x - right.x) <= 1 && left.y + left.height <= right.y,
            first + ' · lệch cột ở ' + width
          )
        }
      }
    }
    await a.page.setViewportSize({ width: 1440, height: 900 })
    console.info('Bàn khám · Hai cặp trường cùng hàng trên desktop, thẳng cột trên mobile')
    await capture(a.page, '3523-mau-co', a.page.getByLabel('Tổng số buổi'))
    await click(a, 'Áp dụng mẫu')
    const applied = a.page.getByText(/Đã áp dụng mẫu Cổ · v1/)
    await applied.waitFor()
    assert.equal(await a.page.getByText(/Gói tham chiếu/).count(), 0)
    const lastMethod = a.page
      .getByRole('listitem')
      .filter({ hasText: desired.at(-1).name })
      .last()
    await capture(a.page, '3523-khong-goi', lastMethod)
    if (process.argv.includes('--retired-template')) {
      // Simulate a withdrawal by the catalog owner while a draft is open in this isolated browser fixture.
      const retired = await fixture.pool.query(
        'UPDATE condition_templates SET ended_at=clock_timestamp() WHERE id=$1 AND ended_at IS NULL',
        [template.id]
      )
      assert.equal(retired.rowCount, 1)
      await click(a, 'Cập nhật danh sách')
      const warning = a.page.getByRole('alert').filter({ hasText: 'Mẫu đã đổi hoặc ngừng áp dụng' })
      await warning.waitFor()
      assert.equal(await button(a, 'Ký chỉ định').isDisabled(), true)
      assert.equal(await a.page.getByLabel('Nhận định của bác sĩ').inputValue(), 'Khám thử tại bàn')
      assert.equal(
        (await read(a)).options.templates.some((t) => t.groupId === template.groupId),
        false
      )
      await capture(a.page, '741-template-expired', warning)
      await warning.getByRole('button', { name: 'Chọn lại danh mục' }).click()
      await group.selectOption({ label: 'Cổ' })
      assert.equal(await button(a, 'Áp dụng mẫu').count(), 0)
      assert.equal((await fixture.pool.query('SELECT id FROM treatment_orders WHERE visit_id=$1', [id])).rowCount, 0)
      assert.deepEqual(errors, [])
      console.info('POS-25-S1 · Chặn ký nháp sau ngừng mẫu, giữ nhận định và không gợi lại mẫu cũ')
      break clinicalSmoke
    }
    await click(a, 'Ký chỉ định')
    await capture(a.page, '3523-ky', a.page.getByRole('alertdialog'))
    const [response] = await Promise.all([
      a.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/confirm-order')),
      confirm(a, 'Ký chỉ định')
    ])
    assert.equal(response.status(), 200, await response.text())
    const {
      rows: [signed]
    } = await fixture.pool.query(
      `
      SELECT o.service_package_id,c.default_package_id,o.ordered_items,o.clinical_review->'template' AS template
      FROM treatment_orders o JOIN visits v ON v.id=o.visit_id JOIN treatment_courses c ON c.id=v.course_id
      WHERE o.visit_id=$1`,
      [id]
    )
    assert.equal(signed.service_package_id, null)
    assert.equal(signed.default_package_id, null)
    assert.deepEqual(signed.template, { id: template.id, version: 1, groupId: template.groupId })
    assert.deepEqual(
      signed.ordered_items.map((i) => i.procedureVersionId),
      template.procedures
    )
    assert.equal((await board()).visits.find((v) => v.visitId === id).state, 'QUEUED_FOR_BED')
    assert.deepEqual(errors, [])
    console.info('Q98 · Áp dụng mẫu không có gói tương ứng, ký và chuyển đúng lượt sang chờ phân giường')
    break clinicalSmoke
  }
  if (categoryReview && unknownCategory) {
    await click(a, 'Cập nhật danh sách')
    const missingOrigin = a.page.getByRole('status').filter({ hasText: 'Nhóm Vai gáy cần đối chiếu mốc xác nhận.' })
    await missingOrigin.waitFor()
    await capture(a.page, '515-thieu-moc', missingOrigin)
    assert.equal(await a.page.getByLabel('Ghi kết quả tiếp tục nhóm bệnh').count(), 0)
    assert.equal(await button(a, 'Gửi duyệt chuyên môn').count(), 0)
    assert.equal(await a.page.getByText(/Rà nhóm Vai gáy · Ngày/).count(), 0)
    const current = (await read(a)).options
    assert.equal(current.currentCategoryId, null)
    assert.deepEqual(current.categoryNotices, [
      { categoryId: await group.inputValue(), origin: null, day: null, status: 'UNKNOWN' }
    ])
    const outside = await b.get('flow/' + id)
    assert.equal(outside.status(), 200)
    assert.equal('options' in (await outside.json()), false)
    console.info(
      'POS-11-S5 · Thiếu nguồn trả UNKNOWN, không suy ngày gốc, không mở thao tác rà sai và không lộ dữ liệu tại Điều phối'
    )
    break clinicalSmoke
  }
  if (categoryReview) {
    assert.equal(await a.page.getByText(/Rà nhóm Vai gáy/).count(), 0)
    const state = await read(a)
    const oldOrder = await previousCategory(state.now - 20 * 86400000, 'Sổ giả lập')
    assert.ok(oldOrder)
    if (jointReview || splitReview || policyMode) {
      const { id: codeId, code, version } = options.diagnoses[0]
      await fixture.pool.query(
        `WITH prior AS (
        INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,
          intake_window_snapshot,checked_in_by_user_id,is_retroactive_backfill,diagnosis_snapshot)
        SELECT uuidv4(),v.patient_id,v.course_id,1,'COMPLETED',
          to_timestamp($2::bigint/1000.0)-entry*interval '1 day',
          '{"windowKey":"CODE-BROWSER"}',v.checked_in_by_user_id,true,$4
        FROM visits v CROSS JOIN generate_series(1,$3::int) entry WHERE v.id=$1
        RETURNING id,arrived_at
      ), orders AS (
        INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,ordered_items,confirmed_by_user_id)
        SELECT uuidv4(),v.id,o.service_package_id,'{}',jsonb_build_array(jsonb_build_object(
          'orderItemId',uuidv4(),'procedureId',m.procedure_id,'procedureVersionId',m.id,'requestedOrder',1)),o.confirmed_by_user_id
        FROM prior v CROSS JOIN treatment_orders o
        CROSS JOIN procedure_versions m JOIN procedures p ON p.id=m.procedure_id
        WHERE o.id=$5 AND m.status='ACTIVE' AND p.code='ELECTRO_ACUPUNCTURE' RETURNING id,visit_id,confirmed_by_user_id
      )
      INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,
        actual_started_at,actual_treatment_end_at,status,treatment_outcome)
      SELECT uuidv4(),o.visit_id,o.id,u.employee_id,'RETROACTIVE',v.arrived_at,
        v.arrived_at+interval '1 minute','COMPLETED','NORMAL'
      FROM orders o JOIN prior v ON v.id=o.visit_id JOIN users u ON o.confirmed_by_user_id=u.id`,
        [id, state.now, options.reviewAfter, { id: codeId, code, version, source: 'Dữ liệu thử' }, oldOrder]
      )
      if (policyMode)
        await fixture.pool.query(
          `
        INSERT INTO treatment_session_steps(id,session_id,procedure_version_id,procedure_id,method_snapshot,
          procedure_execution_id,order_item_id,sequence_no,step_kind,historical_participants,actual_started_at,actual_ended_at,status)
        SELECT uuidv4(),t.id,m.id,p.id,'{}',uuidv4(),(o.ordered_items->0->>'orderItemId')::uuid,1,'HISTORICAL',
          jsonb_build_array(jsonb_build_object('employeeId',t.primary_employee_id,'role','DIRECT')),
          t.actual_started_at,t.actual_treatment_end_at,'COMPLETED'
        FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id JOIN treatment_orders o ON o.id=t.order_id
        CROSS JOIN procedures p
        JOIN procedure_versions m ON m.procedure_id=p.id AND m.status='ACTIVE'
        WHERE v.patient_id=(SELECT patient_id FROM visits WHERE id=$1)
          AND v.is_retroactive_backfill AND p.code='ELECTRO_ACUPUNCTURE'
        ORDER BY t.actual_treatment_end_at,t.id LIMIT (SELECT max(max_procedure_uses) FROM scheduling_policies)
      `,
          [id]
        )
    }
    await a.page.getByRole('button', { name: 'Cập nhật danh sách' }).click()
    if (policyMode === 'PROCEDURE') await a.page.getByText('Rà chuỗi mã bệnh', { exact: true }).waitFor()
    else await a.page.getByText(/Rà nhóm Vai gáy · Ngày 21\. Mốc xác nhận/).waitFor()
    assert.equal(await group.inputValue(), options.primaryGroups.find((g) => g.name === 'Vai gáy').id)
    // The fixture just changed the clinical history behind an open draft.
    if ((await read(a)).options.historyRevision !== options.historyRevision) {
      const check = button(a, 'Đã đối chiếu lượt khám')
      await check.waitFor()
      assert.equal(await button(a, 'Lưu kết quả và trả bàn').isDisabled(), true)
      assert.equal(await a.page.getByLabel('Nhận định của bác sĩ').inputValue(), 'Khám thử tại bàn')
      await check.press('Enter')
      await check.waitFor({ state: 'detached' })
    }
    console.info('POS-11-S1 · Không nhắc ngày 20, hiển thị đúng ngày 21 và giữ nhóm đã chọn')
  }
  if (summaryReview) {
    await capture(a.page, 'ux-code', button(a, 'Chọn mã bệnh'))
    await button(a, 'Chọn mã bệnh').press('Enter')
    await a.page.getByRole('dialog').waitFor()
    await a.page.keyboard.press('Escape')
    await a.page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal(await a.page.getByLabel('Mã bệnh').inputValue(), '')
  }
  await a.page.getByLabel('Mã bệnh').selectOption({ index: 1 })
  if (summaryReview) {
    await click(a, 'Nhập căn cứ')
    assert.ok(
      await a.page.getByLabel('Căn cứ chỉ định').evaluate((input) => input === document.activeElement && !input.value)
    )
  }
  await a.page.getByLabel('Căn cứ chỉ định').fill('Sổ thử nghiệm')
  if (summaryReview) {
    await click(a, 'Chọn thủ thuật')
    assert.ok(await button(a, 'Áp dụng mẫu').evaluate((node) => node === document.activeElement))
    await capture(a.page, 'ux-methods', button(a, 'Áp dụng mẫu'))
    console.info('OK · Đi tới nhận định, mã bệnh, căn cứ và mẫu, không tự nhập hay áp dụng')
  }
  if (categoryReview && process.env.CLINICFLOW_SHOTS)
    await capture(a.page, '741-template-before', button(a, 'Áp dụng mẫu'))
  await click(a, 'Áp dụng mẫu')
  await a.page.getByText(/Đã áp dụng mẫu Vai gáy/).waitFor()
  if (categoryReview && process.env.CLINICFLOW_SHOTS)
    await capture(a.page, '741-template-applied', a.page.getByText(/Đã áp dụng mẫu Vai gáy/))
  if (bookDraft) {
    const { exerciseBook } = await import('./demo/book-draft.mjs')
    await exerciseBook({ a, b, button, confirm, click, station, id, read, fixture, board, password: demo.password })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (workspaceReadiness) {
    const { checkReadiness } = await import('./demo/workspace-readiness.mjs')
    await checkReadiness({ a, b, station, fixture, id, button, click, confirm, write, read, board, touchDispatch })
    const audit = await station(1)
    assert.equal((await audit.post('login', { username: 'admin', password: demo.password })).status(), 200)
    await audit.page.goto(audit.origin + '/audit')
    const entry = audit.page.getByRole('row').filter({ hasText: 'Đổi nhiệm vụ khám và điều trị' }).first()
    await entry.getByRole('button').click()
    const dialog = audit.page.getByRole('dialog', { name: 'Chi tiết nhật ký' })
    await dialog.getByText('CF7-T1', { exact: true }).waitFor()
    const row = dialog.getByRole('row').filter({ hasText: 'Nhận điều trị' })
    assert.deepEqual(await row.getByRole('cell').allTextContents(), ['Nhận điều trị', 'Bật', 'Tắt'])
    await layout(audit, '728-nhat-ky')
    console.info('POS-07 · Nhật ký đúng mã nhân viên, trước và sau khi tắt điều trị')
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  if (workspaceUX) {
    const { checkClinical } = await import('./demo/workspace-ux.mjs')
    await checkClinical({ a, b, c, station, fixture, id, button, errors })
    assert.deepEqual(errors, [])
    break clinicalSmoke
  }
  assert.equal(await a.page.getByLabel('Gói điều trị').count(), 0)
  if (policyMode) {
    const detail = await read(a),
      pkg = detail.options.packages.find((p) => p.code === 'PKG_EC')
    assert.equal(detail.options.clinicalLimitMode, policyMode)
    assert.equal(
      detail.options.categoryNotices.some((n) => n.status === 'DUE'),
      policyMode !== 'PROCEDURE'
    )
    assert.equal(
      pkg.conditions.some((n) => !n.allowed),
      policyMode !== 'CATEGORY'
    )
    assert.equal(detail.options.reviewRequired, true)
    const proposal = {
      action: 'SIGN_ORDER',
      visitId: id,
      visitVersion: detail.visitVersion,
      examVersion: detail.examVersion,
      result: 'Khám thử tại bàn',
      historyRevision: detail.options.historyRevision,
      packageId: pkg.id,
      diagnosisId: options.diagnoses[0].id,
      primaryGroupId: detail.options.currentCategoryId,
      total: 10,
      source: 'Sổ thử nghiệm'
    }
    if (policyMode === 'CATEGORY') {
      const noReview = await write(a, detail, proposal)
      assert.equal(noReview.status(), 409)
      assert.equal((await noReview.json()).error.code, 'DIAGNOSIS_REVIEW')
    }
    const response = await write(a, detail, {
      ...proposal,
      review: { decision: 'CONTINUE', source: 'Hồ sơ mẫu', reason: 'Đã kiểm mã' }
    })
    assert.equal(response.status(), policyMode === 'CATEGORY' ? 200 : 409)
    if (policyMode !== 'CATEGORY') assert.equal((await response.json()).error.code, 'PROCEDURE_LIMIT')
    else {
      const first = await board()
      assert.ok(first.plan.categoryNotices.some((n) => n.visitId === id && n.day === 21))
      assert.ok(first.plan.immediate.some((x) => x.visit === id))
      const allocate = (state) =>
        write(b, state, { action: 'ALLOCATE', revision: state.plan.revision, proposal: state.plan.proposal })
      await publishMode('BOTH')
      assert.equal((await allocate(first)).status(), 409)
      const blockedPlan = await board()
      assert.ok(blockedPlan.plan.skipped.some((x) => x.visit === id))
      await publishMode('CATEGORY')
      const fresh = await allocate(await board())
      assert.equal(fresh.status(), 200, await fresh.text())
      const {
        rows: [assigned]
      } = await fixture.pool.query(
        `
        SELECT s.id,u.username FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
        JOIN users u ON u.employee_id=s.assigned_employee_id WHERE t.visit_id=$1 ORDER BY s.sequence_no LIMIT 1`,
        [id]
      )
      const technician = assigned.username === 'tech2' ? c : await station(2)
      if (technician !== c) await technician.login(assigned.username, 'TECHNICIAN')
      await publishMode('PROCEDURE')
      const detail = await read(technician)
      assert.equal(detail.categoryNotice, null)
      const start = await write(technician, detail, {
        action: 'START_STEP',
        visitId: id,
        sessionVersion: detail.sessionVersion,
        stepId: assigned.id
      })
      assert.equal(start.status(), 409)
      assert.equal((await start.json()).error.code, 'HISTORY_REVIEW')
      console.info('POS-11 · Đổi chế độ làm cũ phương án, kiểm giới hạn lại trước pha chưa chạy')
    }
    console.info('POS-11-S3 · ' + policyMode + ' hiển thị đúng cảnh báo và chặn đúng tại lệnh ký')
    break clinicalSmoke
  }
  if (splitReview) {
    const [reviewer, racer] = await Promise.all([station(1), station(1)])
    await Promise.all([reviewer.login('doctor2', 'DOCTOR'), racer.login('doctor3', 'DOCTOR')])
    await a.page.getByLabel('Mã bệnh').selectOption(options.diagnoses[0].id)
    await click(a, 'Gửi duyệt chuyên môn')
    await confirm(a, 'Gửi duyệt')
    await a.page.getByText('Đang chờ duyệt', { exact: true }).waitFor()
    const queue = async (x) => {
      const response = await x.get('clinical-reviews')
      assert.equal(response.status(), 200, await response.text())
      return response.json()
    }
    const find = async (x) => (await queue(x)).items.find((r) => r.patientCode === 'CF7-01')
    const own = await find(a),
      other = await find(reviewer)
    assert.ok(own.category && !own.diagnosis && other.diagnosis && !other.category)
    assert.equal((await reviewer.get('flow/' + id)).status(), 404)
    assert.equal((await b.get('clinical-reviews')).status(), 403)
    assert.equal((await board()).visits.find((r) => r.visitId === id).bed, null)
    if (reviewPreview) {
      await browser.close()
      browser = undefined
      console.info('ClinicFlow Web · ' + demo.origin + '/login · Dữ liệu giả')
      console.info('CF7-01 đã chờ duyệt. doctor rà nhóm · doctor2 rà mã · doctor ký bản đã duyệt.')
      console.info('Mật khẩu demo: ' + demo.password)
      await new Promise((resolve) => {
        process.once('SIGINT', resolve)
        process.once('SIGTERM', resolve)
      })
      break clinicalSmoke
    }
    if (reviewDeparture) {
      const refused = await write(reviewer, await queue(reviewer), {
        action: 'DECIDE_CLINICAL_REVIEW',
        outcome: 'DECLINE',
        reviewId: other.id,
        reviewVersion: other.version,
        part: 'DIAGNOSIS',
        reason: 'Chưa đủ căn cứ mẫu'
      })
      assert.equal(refused.status(), 200, await refused.text())
      const current = await board(),
        visit = current.visits.find((row) => row.visitId === id)
      assert.equal(visit.state, 'IN_INITIAL_EXAM')
      assert.equal(visit.reviewStatus.status, 'DECLINED')
      const command = {
        action: 'REVIEW_DEPARTURE',
        visitId: id,
        visitVersion: visit.version,
        reviewId: other.id,
        reviewVersion: visit.reviewStatus.version,
        confirmed: true
      }
      assert.equal((await write(b, current, command)).status(), 409)
      await a.page.getByRole('heading', { name: 'Không phê duyệt' }).waitFor()
      await click(a, 'Lưu kết quả và trả bàn')
      await confirm(a, 'Trả bàn')
      await a.page.getByLabel('Nhận định của bác sĩ').waitFor({ state: 'hidden' })
      const left = await board()
      command.visitVersion = left.visits.find((row) => row.visitId === id).version
      const key = crypto.randomUUID()
      const closed = await write(b, left, command, key)
      assert.equal(closed.status(), 200, await closed.text())
      assert.deepEqual(await (await write(b, left, command, key)).json(), await closed.json())
      const {
        rows: [status]
      } = await fixture.pool.query(
        `
        SELECT v.status,c.completed_sessions,c.status AS course,r.status AS review,
          EXISTS(SELECT FROM treatment_sessions t WHERE t.visit_id=v.id) AS bed,
          v.cancel_or_stop_reason AS reason
        FROM visits v JOIN treatment_courses c ON c.id=v.course_id JOIN visit_clinical_reviews r ON r.visit_id=v.id
        WHERE v.id=$1`,
        [id]
      )
      assert.deepEqual(status, {
        status: 'LEFT_WAITING',
        completed_sessions: 0,
        course: 'PENDING_INITIAL_EXAM',
        review: 'DEPARTED',
        bed: false,
        reason: 'Chưa đủ căn cứ mẫu'
      })
      console.info('POS-12-S4 · Từ chối, trả bàn và xác nhận ra về riêng. Gửi lại cùng khóa không cộng lượt')
      break clinicalSmoke
    }
    const approveCode = {
      action: 'DECIDE_CLINICAL_REVIEW',
      outcome: 'APPROVE',
      reviewId: other.id,
      reviewVersion: other.version,
      diagnosis: { source: 'Sổ rà mã', reason: 'Giữ mã theo khám lại' }
    }
    const wrong = await write(a, await queue(a), approveCode)
    assert.equal(wrong.status(), 403)
    await click(a, /^Hàng chờ duyệt/)
    await a.page
      .getByRole('region', { name: 'Hàng chờ duyệt chuyên môn' })
      .getByRole('button', { name: /CF7-01/ })
      .click()
    await a.page.getByLabel('Căn cứ rà nhóm bệnh').fill('Căn cứ mẫu của bác sĩ A')
    await a.page.getByLabel('Lý do rà nhóm bệnh').fill('Tiếp tục nhóm đang điều trị')
    await layout(a, 'hang-cho-duyet')
    await click(a, 'Ghi kết quả duyệt')
    await confirm(a, 'Ghi kết quả duyệt')
    await a.page.getByText('Nội dung này đã rời hàng chờ.').waitFor()
    if (process.argv.includes('--review-race')) {
      const { competingReviews } = await import('./demo/competing-reviews.mjs')
      await competingReviews({
        reviewer,
        racer,
        queue,
        write,
        click,
        confirm,
        layout,
        pool: fixture.pool,
        id,
        reviewId: other.id
      })
      break clinicalSmoke
    }
    const remaining = await find(reviewer),
      status = await queue(reviewer)
    const returnRequest = {
      action: 'DECIDE_CLINICAL_REVIEW',
      outcome: 'RETURN',
      reviewId: remaining.id,
      reviewVersion: remaining.version,
      part: 'DIAGNOSIS',
      reason: 'Cần tóm tắt lần đối chiếu mới'
    }
    // Reproduce a slow SSE refresh while the doctor navigates back to the visit.
    const resume = Promise.withResolvers()
    await a.page.route(
      '**/api/v1/clinical-reviews',
      async (route) => {
        await resume.promise
        await route.continue()
      },
      { times: 1 }
    )
    try {
      assert.equal((await write(reviewer, status, returnRequest)).status(), 200)
      const section = a.page.getByRole('region', { name: 'Hàng chờ duyệt chuyên môn' })
      await section.locator('[aria-busy=true]').waitFor()
      assert.equal(await button(a, 'Về Bàn khám').isEnabled(), true)
      await click(a, 'Về Bàn khám')
      await section.waitFor({ state: 'detached' })
    } finally {
      resume.resolve()
    }
    await a.page.getByText('Cần bổ sung căn cứ', { exact: true }).waitFor()
    assert.equal(await find(reviewer), undefined)
    const returned = await read(a)
    const noEvidence = await write(a, returned, { ...returned.clinicalReview.draft, action: 'OPEN_CLINICAL_REVIEW' })
    assert.equal(noEvidence.status(), 409)
    assert.equal((await noEvidence.json()).error.code, 'REVIEW_NEEDS_NEW_EVIDENCE')
    assert.ok(await button(a, 'Gửi lại để duyệt').isDisabled())
    await a.page.getByLabel('Căn cứ bổ sung').fill('Đã đối chiếu sổ mẫu lần thứ hai')
    await click(a, 'Gửi lại để duyệt')
    await confirm(a, 'Gửi duyệt')
    await a.page.getByText('Đang chờ duyệt', { exact: true }).waitFor()
    assert.equal(await find(a), undefined)
    const revised = await find(reviewer)
    const command = { ...approveCode, reviewId: revised.id, reviewVersion: revised.version }
    const responses = await Promise.all([
      write(reviewer, await queue(reviewer), command),
      write(racer, await queue(racer), command)
    ])
    assert.deepEqual(responses.map((r) => r.status()).sort(), [200, 409])
    await button(a, 'Ký bản đã duyệt').waitFor()
    await click(a, 'Ký bản đã duyệt')
    const [signed] = await Promise.all([
      a.page.waitForResponse(
        (r) => r.url().endsWith('/visits/' + id + '/confirm-order') && r.request().method() === 'POST'
      ),
      confirm(a, 'Ký bản đã duyệt')
    ])
    assert.equal(signed.status(), 200, await signed.text())
    const {
      rows: [stored]
    } = await fixture.pool.query(
      `
      SELECT r.status,(o.clinical_review->'categoryAssessment'->>'actorId') AS category,
        v.diagnosis_review->>'actor' AS diagnosis,o.confirmed_by_user_id AS signer
      FROM visit_clinical_reviews r JOIN treatment_orders o ON o.visit_id=r.visit_id JOIN visits v ON v.id=r.visit_id
      WHERE r.id=$1`,
      [revised.id]
    )
    assert.equal(stored.status, 'USED')
    assert.equal(stored.category, stored.signer)
    assert.notEqual(stored.diagnosis, stored.signer)
    console.info(
      'POS-12-S2/S3 · Hai bác sĩ chia quyền, trả và gửi lại có căn cứ, hai lệnh tranh chấp chỉ duyệt một lần'
    )
    break clinicalSmoke
  }
  if (categoryReview) {
    await group.selectOption({ label: 'Cổ' })
    assert.equal(await a.page.getByText(/Rà nhóm Vai gáy/).count(), 0)
    await group.selectOption({ label: 'Vai gáy' })
    await a.page.getByText(/Rà nhóm Vai gáy · Ngày 21/).waitFor()
    assert.equal(await a.page.getByLabel('Căn cứ chỉ định').inputValue(), 'Sổ thử nghiệm')
    assert.equal((await read(a)).visitId, id)
    assert.deepEqual(errors, [])
    console.info('POS-25-S2/7.43 · Áp dụng mẫu, đổi nhóm và kiểm nội dung nháp vẫn thuộc đúng lượt')
    if (changeCategory || denyCategory) await group.selectOption({ label: 'Cổ' })
    else await a.page.getByLabel('Ghi kết quả tiếp tục nhóm bệnh').check()
    if (denyCategory) {
      await a.page.getByText('Đổi nhóm bệnh cần bác sĩ có quyền rà nhóm.').waitFor()
      assert.equal(await a.page.getByLabel('Căn cứ rà nhóm bệnh').count(), 0)
      assert.ok(await button(a, 'Ký chỉ định').isDisabled())
      const detail = await read(a),
        newGroup = options.primaryGroups.find((g) => g.name === 'Cổ')
      const request = {
        action: 'SIGN_ORDER',
        visitId: id,
        visitVersion: detail.visitVersion,
        examVersion: detail.examVersion,
        historyRevision: detail.options.historyRevision,
        packageId: options.packages.find((p) => p.code === 'PKG_EC').id,
        diagnosisId: options.diagnoses[0].id,
        total: 10,
        result: 'Khám thử tại bàn',
        source: 'Sổ thử nghiệm',
        primaryGroupId: newGroup.id,
        categoryReview: { expectedGroupId: options.currentCategoryId, source: 'Sổ rà', reason: 'Thử đổi nhóm' }
      }
      assert.equal((await write(a, detail, request)).status(), 403)
      assert.equal(
        (
          await write(a, detail, {
            ...request,
            categoryReview: undefined,
            primaryGroupId: options.currentCategoryId,
            review: { decision: 'CONTINUE', source: 'Sổ rà mã', reason: 'Thử quyền' }
          })
        ).status(),
        403
      )
      const stored = await fixture.pool.query('SELECT id FROM treatment_orders WHERE visit_id=$1', [id])
      assert.equal(stored.rowCount, 0)
      console.info('POS-12 · Thiếu từng quyền bị từ chối, lượt chưa có chỉ định mới')
      break clinicalSmoke
    }
    const evidenceSource = 'Sổ kiểm tra nhóm'
    const evidenceReason = 'Đã đối chiếu kết quả khám lại tại bàn'
    await a.page.getByLabel('Căn cứ rà nhóm bệnh').fill(evidenceSource)
    await a.page.getByLabel('Lý do rà nhóm bệnh').fill(evidenceReason)
    if (!jointReview)
      await capture(a.page, changeCategory ? '515-doi' : '515-giu', a.page.getByLabel('Căn cứ rà nhóm bệnh'))
    if (jointReview) {
      await a.page.getByRole('region', { name: 'Kết quả rà chuỗi mã' }).waitFor()
      assert.equal((await read(a)).options.consecutive, options.reviewAfter)
      await a.page.getByLabel('Mã bệnh').selectOption(options.diagnoses[0].id)
      await a.page.getByLabel('Căn cứ rà chuỗi mã').fill('Sổ rà mã kiểm thử')
      await a.page.getByLabel('Lý do rà chuỗi mã').fill('Đã rà và giữ mã đang có')
      await capture(a.page, '3523-ra-nhom-va-ma', a.page.getByRole('region', { name: 'Kết quả rà chuỗi mã' }))
    }
    await click(a, 'Ký chỉ định')
    const categoryAction = changeCategory ? 'Ký và đổi nhóm' : 'Ký và giữ nhóm'
    await a.page.getByRole('alertdialog', { name: categoryAction + '?' }).waitFor()
    if (!jointReview)
      await capture(a.page, changeCategory ? '515-ky-doi' : '515-ky-giu', a.page.getByRole('alertdialog'))
    if (jointReview) await capture(a.page, '3523-ky-hai-quyet-dinh', a.page.getByRole('alertdialog'))
    const [signed] = await Promise.all([
      a.page.waitForResponse(
        (r) => r.url() === a.origin + '/api/v1/visits/' + id + '/confirm-order' && r.request().method() === 'POST'
      ),
      confirm(a, categoryAction)
    ])
    assert.equal(signed.status(), 200)
    const result = (await signed.json()).value
    assert.equal(result.categoryDecision, changeCategory ? 'CHANGE' : 'CONTINUE')
    const {
      rows: [latest]
    } = await fixture.pool.query(
      `SELECT clinical_review->>'primaryGroupId' AS group_id,
      clinical_review->'categoryAssessment' AS assessment
      FROM treatment_orders WHERE visit_id=$1`,
      [id]
    )
    assert.equal(latest.group_id, options.primaryGroups.find((g) => g.name === (changeCategory ? 'Cổ' : 'Vai gáy')).id)
    assert.equal(latest.assessment.categoryId, options.currentCategoryId)
    assert.equal(latest.assessment.decision, result.categoryDecision)
    assert.equal(latest.assessment.source, evidenceSource)
    assert.equal(latest.assessment.reason, evidenceReason)
    if (jointReview) {
      const {
        rows: [visit]
      } = await fixture.pool.query('SELECT diagnosis_review,patient_id,course_id FROM visits WHERE id=$1', [id])
      assert.equal(visit.diagnosis_review.decision, 'CONTINUE')
      assert.equal(visit.diagnosis_review.primaryCode, options.diagnoses[0].code)
      assert.equal(visit.diagnosis_review.catalogId, options.diagnoses[0].id)
      assert.equal(visit.diagnosis_review.historyRevision, signed.request().postDataJSON().command.historyRevision)
      assert.equal(visit.diagnosis_review.patientId, visit.patient_id)
      assert.equal(visit.diagnosis_review.visitId, id)
      assert.equal(latest.assessment.patientId, visit.patient_id)
      assert.equal(latest.assessment.courseId, visit.course_id)
      assert.equal(visit.diagnosis_review.source, 'Sổ rà mã kiểm thử')
      assert.equal(visit.diagnosis_review.actor, latest.assessment.actorId)
      assert.equal(visit.diagnosis_review.reviewedAt, latest.assessment.reviewedAt)
      console.info('POS-12-S1 · Cùng một lần ký ghi đủ quyết định rà nhóm và rà mã')
    }
    const { rowCount } = await fixture.pool.query(
      `SELECT 1 FROM audit_logs
      WHERE entity_id=$1 AND action_code='PRIMARY_CATEGORY_REVIEWED' AND reason=$2`,
      [id, evidenceReason]
    )
    assert.equal(rowCount, 1)
    console.info(
      'POS-11-S2 · Ký và ghi kết quả ' + (changeCategory ? 'đổi nhóm' : 'tiếp tục nhóm') + ' trong cùng giao dịch'
    )
    break clinicalSmoke
  }
  const pair = a.page.getByLabel('Cho phép chồng thủ thuật')
  assert.equal(await pair.isChecked(), false)
  await pair.check()
  await group.selectOption('')
  assert.equal(await pair.count(), 0)
  await group.selectOption({ label: 'Vai gáy' })
  assert.equal(await pair.isChecked(), false)
  await pair.check()
  const otherGroup = options.primaryGroups.find((g) => g.name === 'Cổ')
  assert.ok(otherGroup)
  await group.selectOption(otherGroup.id)
  assert.equal(await pair.count(), 0)
  await group.selectOption({ label: 'Vai gáy' })
  await pair.check()
  await click(a, 'Điều chỉnh liệu trình')
  assert.equal(
    await a.page.getByLabel('Gói điều trị').inputValue(),
    options.packages.find((p) => p.code === 'PKG_EC').id
  )
  await click(a, 'Bỏ Cứu')
  assert.equal(await pair.count(), 0)
  await a.page.getByLabel('Thêm thủ thuật').selectOption({ label: 'Cứu' })
  if (multiOrder) await a.page.getByLabel('Thêm thủ thuật').selectOption({ label: 'Xoa bóp' })
  assert.equal(await pair.isChecked(), false)
  await click(a, 'Xong')
  await pair.check()
  if (multiOrder) await capture(a.page, '007-chi-dinh', pair)
  if (sequential) {
    await a.page.context().setOffline(true)
    await a.page.getByText('Chưa thể kiểm tra phiên').waitFor()
    assert.equal(await a.page.locator('textarea,dialog').count(), 0)
    assert.equal(
      await a.page.evaluate(() => JSON.stringify([sessionStorage, localStorage]).includes('Sổ thử nghiệm')),
      false
    )
    await a.page.context().setOffline(false)
    await a.page.getByText(/Đã khôi phục nháp/).waitFor()
    assert.equal(await a.page.getByLabel('Căn cứ chỉ định').inputValue(), 'Sổ thử nghiệm')
    assert.equal(await pair.isChecked(), false)
    await pair.check()
    console.info('OK · Mất kết nối ẩn hồ sơ, đúng phiên lấy lại nháp và phải chọn lại cặp')
  }
  await click(a, 'Ký chỉ định kết hợp')
  await a.page.getByRole('alertdialog').waitFor()
  await a.page.keyboard.press('Escape')
  assert.equal(await pair.isChecked(), true)
  assert.equal((await board()).visits.find((v) => v.visitId === id).signedPair, false)
  await layout(a, 'doctor')
  const examSummary = await inspectSummary(a.page, 'ps-doctor')
  assert.equal(examSummary.visitId, id)
  assert.ok(examSummary.summary.examination.startedAt)
  assert.equal(examSummary.summary.allocation, null)
  const front = summaryReview ? await station(1) : null
  if (front) {
    await fixture.pool.query(
      "UPDATE patients SET birth_date='1986-03-19',birth_year=1986,gender='FEMALE' WHERE internal_code='CF7-01'"
    )
    await front.login('reception', 'RECEPTION')
    await front.page.getByRole('searchbox', { name: 'Tìm bệnh nhân' }).fill('CF7-01')
    await front.page.getByRole('button', { name: 'Mở hồ sơ CF7-01' }).click()
    const panel = front.page.getByRole('complementary', { name: 'Hồ sơ bệnh nhân' })
    await panel.getByText('Đang khám', { exact: true }).waitFor()
    const actual = await panel.locator('time').evaluateAll((nodes) => nodes.map((n) => n.dateTime))
    assert.deepEqual(actual, [
      examSummary.summary.arrivedAt,
      examSummary.summary.measuredAt,
      examSummary.summary.examination.startedAt
    ])
    await capture(front.page, 'ps-exam', panel)
    await showStation(a.page)
  }
  if (sequential) await pair.uncheck()
  if (draftHandoff) {
    // Keep the old signed request in transit. Change just the assignment in this disposable schema,
    // matching the PG assignment test. There is no production reassignment of an exam in progress.
    const path = a.origin + '/api/v1/visits/' + id + '/confirm-order'
    const sent = a.page.waitForRequest((r) => r.method() === 'POST' && r.url() === path)
    let release
    const wait = new Promise((resolve) => {
      release = resolve
    })
    await a.page.route(
      path,
      async (route) => {
        await wait
        await route.continue()
      },
      { times: 1 }
    )
    await click(a, 'Ký chỉ định kết hợp')
    await confirm(a, 'Ký chỉ định')
    const stale = await sent
    const response = a.page.waitForResponse((r) => r.request() === stale)
    try {
      const changed = await fixture.pool.query(
        `UPDATE initial_examinations e SET examiner_employee_id=u.employee_id,
        version=e.version+1 FROM users u WHERE e.visit_id=$1 AND u.username='doctor2' AND e.status='COMPLETED'
        AND e.version=$2 AND e.examiner_employee_id=(SELECT employee_id FROM users WHERE username='doctor')
        AND EXISTS(SELECT FROM visits v WHERE v.id=e.visit_id AND v.status='PENDING_ORDER_DETAILS')`,
        [id, stale.postDataJSON().command.examVersion]
      )
      assert.equal(changed.rowCount, 1)
      a = await station(1)
      a.page.on('pageerror', (e) => errors.push(e.message))
      await a.login('doctor2', 'DOCTOR')
      await patient(a).click()
      const input = a.page.getByLabel('Căn cứ chỉ định')
      assert.equal(await input.inputValue(), '')
      await a.page.getByLabel('Nhóm bệnh chính').selectOption({ label: 'Vai gáy' })
      await a.page.getByLabel('Mã bệnh').selectOption({ index: 1 })
      await input.fill('Căn cứ mới của B')
      await click(a, 'Áp dụng mẫu')
      await a.page.getByLabel('Cho phép chồng thủ thuật').check()
      await click(a, 'Ký chỉ định kết hợp')
      const written = a.page.waitForResponse((r) => r.url() === path && r.request().method() === 'POST')
      await confirm(a, 'Ký chỉ định')
      assert.equal((await written).status(), 200)
    } finally {
      release()
    }
    const denied = await response
    assert.equal(denied.status(), 404)
    assert.equal((await denied.json()).error.code, 'WORK_NOT_FOUND')
    await patient(originalDoctor).waitFor({ state: 'detached' })
    await originalDoctor.page.getByLabel('Căn cứ chỉ định').waitFor({ state: 'detached' })
    assert.equal((await originalDoctor.get('flow/' + id)).status(), 404)
    const orders = await fixture.pool.query(
      `SELECT u.username FROM treatment_orders o
      JOIN users u ON u.id=o.confirmed_by_user_id WHERE o.visit_id=$1`,
      [id]
    )
    assert.deepEqual(orders.rows, [{ username: 'doctor2' }])
    console.info(
      'OK · B nhận đúng lượt, nháp A không truyền sang, lệnh A đến muộn bị từ chối và chỉ còn một chỉ định B'
    )
  } else {
    await click(a, sequential ? 'Ký chỉ định' : 'Ký chỉ định kết hợp')
    if (multiOrder) {
      const dialog = a.page.getByRole('alertdialog')
      await dialog.getByText(/Cứu khi Điện châm đang chạy máy/).waitFor()
      assert.equal(await dialog.locator('tbody tr').count(), 3)
      await capture(a.page, '007-ky', dialog)
    }
    await confirm(a, 'Ký chỉ định')
  }
  await button(b, /^Phân giường G/).waitFor()
  if (pendingExam) {
    const linked = await fixture.pool.query(
      `SELECT e.id FROM initial_examinations e
      JOIN treatment_orders o ON o.visit_id=e.visit_id WHERE e.visit_id=$1`,
      [id]
    )
    assert.deepEqual(linked.rows, [{ id: pendingExam }])
    console.info('POS-03-S2 · Bổ sung trên đúng lần khám, một chỉ định, không khám lần hai')
  }
  if (front) {
    await showStation(front.page)
    const panel = front.page.getByRole('complementary', { name: 'Hồ sơ bệnh nhân' })
    await panel.getByText('Chờ giường', { exact: true }).waitFor()
    await panel.locator('li[data-state="current"]').getByText('Phân giường').waitFor()
    await capture(front.page, 'ps-signed', panel)
    await front.page.context().close()
    await showStation(b.page)
    console.info('OK · Tiếp nhận thấy cùng lượt đổi từ Đang khám sang Chờ giường qua SSE')
  }
  const { plan, visits } = await board()
  assert.equal(visits.find((v) => v.visitId === id).signedPair, !sequential)
  const allocation = plan.immediate.find((p) => p.visit === id)
  if (summaryReview || multiOrder) {
    const footer = b.page.locator('footer[data-revision]')
    const open = footer.getByRole('button', { name: 'Xem chi tiết', exact: true })
    await open.waitFor()
    assert.ok((await open.innerText()).includes('CF7-01'))
    assert.ok((await open.innerText()).includes('Đề xuất ngay'))
    await capture(b.page, multiOrder ? '007-de-xuat' : 'ux-placement', footer, /^Sơ đồ ·/)
    await open.press('Enter')
    await b.page.getByRole('dialog').filter({ hasText: 'CF7-01' }).waitFor()
    await b.page.keyboard.press('Escape')
    await b.page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal((await board()).visits.find((v) => v.visitId === id).bed, null)
  }
  const machine = allocation.parts.find((p) => p.kind === 'MACHINE_RUN')
  const direct = allocation.parts.find((p) => p.kind === 'DIRECT')
  if (sequential) assert.ok(machine.end <= direct.start)
  else assert.ok(machine.start <= direct.start && direct.end <= machine.end)
  assert.equal(new Set(allocation.parts.map((p) => p.employee)).size, 1)
  if (multiOrder) {
    assert.deepEqual(
      allocation.parts.map((p) => p.kind),
      ['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT', 'DIRECT', 'DIRECT']
    )
    assert.ok(allocation.parts[4].start >= allocation.parts[2].end)
    console.info('FIND-007 · Một cặp đã ký, một KTV, Xoa bóp sau thu máy')
    break clinicalSmoke
  }
  if (selfResume) assert.equal(machine.employee, dualEmployee)
  await click(b, /^Chờ phân giường/)
  await patient(b).click()
  await layout(b, 'dispatch')
  const zone = (await board()).beds.find((bed) => bed.id === allocation.bed).zone
  await b.page.getByLabel('Lọc phòng').selectOption(zone)
  await click(b, 'Lịch tài nguyên')
  await b.page
    .getByRole('region', { name: 'Lịch trong ca' })
    .getByRole('button', { name: /CF7-04.*Quá dự kiến/ })
    .waitFor()
  await click(b, 'Xem công đoạn')
  for (const axis of ['staff', 'machine', 'bed']) {
    await b.page.getByLabel('Trục thời gian').selectOption(axis)
    await b.page
      .getByLabel('Lịch trong ca')
      .getByRole('button', { name: /CF7-01.*Chạy máy/ })
      .first()
      .waitFor()
  }
  await click(b, '5 phút')
  await click(b, '30 phút')
  await click(b, '15 phút')
  await click(b, /^Khoảng trống/)
  await b.page.getByRole('heading', { name: 'Khoảng có thể xếp' }).waitFor()
  await click(b, 'Đóng chi tiết')
  assert.ok(plan.gap)
  // T1 is still treating the overdue patient. A sequential plan can leave too little
  // continuous time for even the shortest approved package on the remaining T2.
  if (sequential && !plan.gap.slots.length) {
    assert.equal(plan.gap.slot, null)
    assert.equal(plan.gap.durationMinutes, 0)
    await click(b, /^Khoảng trống/)
    await b.page.getByText('Chưa xác định được khoảng đủ nguồn lực.').waitFor()
    await click(b, 'Đóng chi tiết')
    console.info('OK · Không dùng giờ dự kiến đã qua của G01 để báo khe trống')
  } else {
    assert.ok(plan.gap.slots.length)
    assert.ok(plan.gap.slots.every((s) => s.end - s.start >= s.requiredMinutes * 60000))
  }
  await layout(b, 'timeline')
  await click(b, 'Phòng thủ thuật')
  await click(b, 'Bảng điều phối')
  assert.equal(await b.page.getByLabel('Lọc phòng').inputValue(), zone)
  await click(b, 'Xem chi tiết')
  await click(b, 'Đóng chi tiết')
  assert.equal((await board()).visits.find((v) => v.visitId === id).bed, null)
  await click(b, 'Phòng thủ thuật')
  await click(b, /^Phân giường G/)
  if (sequential) {
    // Hold the real UI command in flight. If the other station writes before the
    // click, SSE can already have disabled the button and there is no stale POST.
    const path = b.origin + '/api/v1/flow'
    const hold = Promise.withResolvers()
    const delay = async (route) => {
      if (route.request().method() === 'POST') await hold.promise
      await route.continue()
    }
    await b.page.route(path, delay)
    const [pending] = await Promise.all([
      b.page.waitForRequest((r) => r.method() === 'POST' && r.url() === path),
      confirm(b, 'Xác nhận phân giường')
    ])
    try {
      assert.equal(pending.postDataJSON().command.action, 'ALLOCATE')
      const current = await board()
      const done = await write(b, current, {
        action: 'ALLOCATE',
        revision: current.plan.revision,
        proposal: current.plan.proposal
      })
      assert.equal(done.status(), 200)
    } finally {
      hold.resolve()
    }
    const conflict = await pending.response()
    await b.page.unroute(path, delay)
    assert.ok(conflict)
    assert.ok([409, 422].includes(conflict.status()))
    assert.equal((await conflict.json()).error.code, 'STALE_REVISION')
    const changed = b.page.getByRole('alert').filter({ hasText: 'Phương án đã đổi' })
    await changed.getByRole('button', { name: 'Xem lại', exact: true }).first().waitFor()
    assert.equal((await board()).visits.filter((v) => v.visitId === id && v.bed).length, 1)
    assert.deepEqual(errors, [])
    console.info('OK · Không ký kết hợp thì xếp tuần tự, phương án quá hạn bị từ chối')
  } else {
    await confirm(b, 'Xác nhận phân giường')
    if (!mobile) await c.page.setViewportSize({ width: 390, height: 844 })
    await patient(c).tap()
    console.info('OK · Giao khám, đo, ký, lịch ba trục, phân giường cho một nhân viên')
    const step = async (name) => {
      await button(c, name).tap({ timeout: 155000 })
      if (!name.startsWith('Hoàn tất')) return
      const submit = button(c, 'Xác nhận hoàn tất')
      await submit.waitFor()
      assert.ok(await submit.isDisabled())
      const reason = c.page.getByLabel('Lý do hoàn tất sớm')
      if (name === 'Hoàn tất Thiết lập') {
        await button(c, 'Dụng cụ đã sẵn sàng').tap()
        assert.equal(await reason.inputValue(), 'Dụng cụ đã sẵn sàng')
        if (process.env.CLINICFLOW_SHOTS) await capture(c.page, '003-ly-do', submit)
      } else await reason.fill('Rút ngắn bước trên dữ liệu thử')
      await submit.tap()
      await submit.waitFor({ state: 'detached' })
    }
    await button(c, 'Bắt đầu Thiết lập').waitFor()
    if (summaryReview) {
      const meter = c.page.getByRole('progressbar', { name: 'Công đoạn đã hoàn tất' })
      assert.equal(await meter.evaluate((node) => node.value), 0)
      await capture(c.page, 'ux-start', button(c, 'Bắt đầu Thiết lập'))
    }
    assert.ok(
      await button(c, 'Bắt đầu Thiết lập').evaluate((element) =>
        getComputedStyle(element)
          .transitionDuration.split(',')
          .every((value) => parseFloat(value) === 0)
      )
    )
    if (mobile) await c.page.emulateMedia({ reducedMotion: 'no-preference' })
    await layout(c, 'steps')
    const timeline = c.page.locator('details').filter({ has: c.page.locator('summary', { hasText: 'Tiến độ' }) })
    assert.equal(await timeline.evaluate((node) => node.open), false)
    await timeline.locator('summary').tap()
    assert.equal(await timeline.getByRole('listitem').count(), (await read(c)).steps.length)
    await timeline.locator('summary').tap()
    assert.equal(await button(c, 'Bắt đầu Trực tiếp').count(), 0)
    await step('Bắt đầu Thiết lập')
    if (sharedExit) {
      const { exerciseSharedExit } = await import('./demo/shared-exit.mjs')
      await exerciseSharedExit({ fixture, station, c, id, click, confirm, patient, read, write, layout })
      assert.deepEqual(errors, [])
      break clinicalSmoke
    }
    if (selfResume) {
      const { exerciseSelfResume } = await import('./demo/self-resume.mjs')
      await exerciseSelfResume({
        fixture,
        station,
        c,
        id,
        employee: dualEmployee,
        read,
        write,
        click,
        confirm,
        patient,
        step,
        board,
        layout
      })
      assert.deepEqual(errors, [])
      break clinicalSmoke
    }
    await step('Hoàn tất Thiết lập')
    if (process.argv.includes('--early-reason')) {
      await button(c, 'Bắt đầu Chạy máy').waitFor()
      assert.deepEqual(errors, [])
      console.info('OK · FIND-003 · Chọn căn cứ, xác nhận thiết lập, không tự khởi động máy')
      break clinicalSmoke
    }
    await step('Bắt đầu Chạy máy')
    if (changedInsertion) {
      const { checkInsertion } = await import('./demo/insert-change.mjs')
      await checkInsertion({
        owner: retirePairInCatalog ? await station(0) : null,
        password: demo.password,
        fixture,
        id,
        b,
        c,
        board,
        read,
        write,
        button,
        layout,
        recipientId: dualEmployee,
        handoff: process.argv.includes('--insert-handoff')
      })
      assert.deepEqual(errors, [])
      break clinicalSmoke
    }
    if (recovery) {
      await c.page.getByRole('timer').waitFor()
      const before = (await board()).visits.find((v) => v.visitId === id)
      await click(c, 'Thêm thao tác')
      await c.page.getByLabel('Nội dung báo cáo').fill('Máy thử cần kiểm tra')
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'incident-report', button(c, 'Gửi Điều phối'))
      await click(c, 'Gửi Điều phối')
      await click(b, /^Cần nhận/)
      await b.page
        .getByRole('dialog')
        .getByRole('button', { name: /CF7-01/ })
        .click()
      await b.page.getByText('Máy thử cần kiểm tra').waitFor()
      if (process.env.CLINICFLOW_SHOTS) await capture(b.page, 'incident-receive', button(b, 'Nhận xử lý'))
      const reported = (await board()).visits.find((v) => v.visitId === id)
      assert.deepEqual(reported.phases, before.phases)
      assert.equal(reported.bed, before.bed)
      const denied = async (command) => {
        const result = await write(c, await read(c), command)
        assert.ok([403, 404, 409, 422].includes(result.status()), 'Unexpected status ' + result.status())
      }
      const report = {
        action: 'REPORT_ISSUE',
        category: 'DEVICE',
        reason: 'Báo thử trùng',
        visitId: id,
        stepId: reported.issues[0].stepId,
        sessionVersion: reported.sessionVersion
      }
      await denied(report)
      const another = (await board()).visits.find(
        (v) => v.visitId !== id && v.phases.some((p) => p.status === 'IN_PROGRESS')
      )
      await denied({
        ...report,
        visitId: another.visitId,
        sessionVersion: another.sessionVersion,
        stepId: another.phases.find((p) => p.status === 'IN_PROGRESS').id
      })
      await denied({
        action: 'INTERRUPT',
        decision: 'PRESERVE',
        visitId: id,
        reason: 'Không có quyền',
        sessionVersion: reported.sessionVersion
      })
      await denied({
        action: 'HANDOFF',
        recipientId: another.phases[0].employee,
        visitId: id,
        reason: 'Không có quyền',
        stepId: report.stepId,
        sessionVersion: reported.sessionVersion
      })
      const ack = {
        action: 'ACK_ISSUE',
        issueId: reported.issues[0].id,
        visitId: id,
        sessionVersion: reported.sessionVersion
      }
      assert.ok([403, 404].includes((await write(c, await read(c), ack)).status()))
      await click(b, 'Nhận xử lý')
      await c.page.getByText(/Điều phối đã nhận lúc/).waitFor()
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'incident-ack', c.page.getByText(/Điều phối đã nhận lúc/))
      const after = (await board()).visits.find((v) => v.visitId === id)
      assert.deepEqual(after.phases, before.phases)
      assert.equal(after.bed, before.bed)
      assert.equal(after.sessionStatus, 'IN_PROGRESS')
      assert.equal(after.issues.length, 1)
      assert.ok(after.issues[0].ackAt)
      assert.ok([404, 409, 422].includes((await write(b, await board(), ack)).status()))
      console.info(
        'OK · Báo và nhận giữ nguyên giường, người và pha. Chặn báo trùng, khác người, sai quyền và nhận lặp'
      )
      await click(b, 'Đóng chi tiết')
      await click(c, 'Thêm thao tác')
      await click(c, 'Dừng máy')
      await confirm(c, 'Tạm dừng')
      await patient(a).click()
      await a.page.getByLabel('Căn cứ cho phép chạy lại').fill('Đối chiếu thử khi máy dừng')
      if (process.env.CLINICFLOW_SHOTS) await capture(a.page, 'incident-review', button(a, 'Duyệt chạy lại máy'))
      await click(a, 'Duyệt chạy lại máy')
      await confirm(a, 'Duyệt chạy lại')
      await button(c, 'Chạy lại máy').waitFor()
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'incident-approved', button(c, 'Chạy lại máy'))
      assert.equal(
        await button(c, 'Chạy lại máy').evaluate((button) => {
          const box = button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
        }),
        true
      )
      await click(c, 'Chạy lại máy')
      await c.page.getByRole('timer').waitFor()
      assert.equal(await button(c, 'Bắt đầu Trực tiếp').count(), 0)
      assert.ok(!(await read(c)).steps.find((s) => s.kind === 'DIRECT').canStart)
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'incident-resumed', c.page.getByRole('timer'))
      assert.deepEqual(errors, [])
      console.info('OK · Máy dừng, bác sĩ duyệt, nhân viên chạy lại, không tái sử dụng khoảng chèn cũ')
    } else {
      await step('Bắt đầu Trực tiếp')
      await button(c, 'Hoàn tất Trực tiếp').waitFor()
      assert.ok(await button(c, 'Hoàn tất Chạy máy').isDisabled())
      if (interruptWorkspace) {
        const [completed] = await Promise.all([
          c.page.waitForResponse(
            (r) =>
              r.url() === c.origin + '/api/v1/flow' &&
              r.request().method() === 'POST' &&
              r.request().postDataJSON()?.command?.action === 'COMPLETE_STEP'
          ),
          step('Hoàn tất Trực tiếp')
        ])
        assert.equal(completed.status(), 200)
        const { exerciseInterruptWorkspace } = await import('./demo/interrupt-workspace.mjs')
        await exerciseInterruptWorkspace({ fixture, b, c, id, allocation, click, confirm, step, button, board, layout })
        assert.deepEqual(errors, [])
        break clinicalSmoke
      }
      const running = async () =>
        (await read(c)).steps.filter((s) => s.status === 'IN_PROGRESS').map((s) => [s.id, s.started, s.deadline])
      const clocks = await running()
      assert.equal(clocks.length, 2)
      await c.page.reload()
      await patient(c).tap()
      await c.page.getByRole('timer').nth(1).waitFor()
      assert.deepEqual(await running(), clocks)
      await c.page
        .locator('button[data-open-result]')
        .filter({ hasText: 'CF7-01' })
        .filter({ hasText: 'Đang điều trị' })
        .waitFor({ state: 'attached' })
      await layout(c, 'parallel')
      const techSummary = await inspectSummary(c.page, 'ps-tech')
      assert.equal(techSummary.visitId, id)
      assert.ok(techSummary.summary.allocation.startedAt)
      assert.equal(techSummary.summary.allocation.finishedAt, null)
      assert.deepEqual(await running(), clocks)
      assert.equal(await c.page.getByRole('button', { name: 'Xác nhận và đăng xuất' }).count(), 0)
      await click(c, 'Đăng xuất')
      const leave = c.page.getByRole('alertdialog', { name: 'Đăng xuất?' })
      await leave.getByText('Cứu', { exact: true }).waitFor()
      assert.equal(await leave.getByText(/Chạy máy/).count(), 0)
      assert.equal(await leave.getByRole('textbox').count(), 0)
      await layout(c, 'parallel-exit')
      await confirm(c, 'Ở lại')
      assert.deepEqual(await running(), clocks)
      await click(c, 'Thêm thao tác')
      await c.page
        .getByRole('group', { name: 'Tình huống' })
        .getByRole('button', { name: 'Thời gian khác dự kiến' })
        .tap()
      await c.page.getByLabel('Nội dung báo cáo').fill('Thời gian thử khác dự kiến')
      if (summaryReview) await capture(c.page, 'tech-time', button(c, 'Gửi Điều phối'))
      await click(c, 'Gửi Điều phối')
      await click(c, 'Thêm thao tác')
      await c.page
        .getByRole('group', { name: 'Tình huống' })
        .getByRole('button', { name: 'Thời gian khác dự kiến' })
        .tap()
      await c.page.getByText(/Đã gửi tình huống/).waitFor()
      assert.ok(await button(c, 'Gửi Điều phối').isDisabled())
      if (summaryReview) await capture(c.page, 'tech-sent', button(c, 'Gửi Điều phối'))
      await click(c, 'Đóng chi tiết')
      const live = (await board()).visits.find((v) => v.visitId === id)
      assert.equal(live.bed, allocation.bed)
      assert.equal(live.phases.filter((p) => p.status === 'IN_PROGRESS').length, 2)
      for (const [stepId, start, deadline] of clocks) {
        const phase = live.phases.find((s) => s.id === stepId)
        assert.equal(phase.actualStart, start)
        assert.equal(phase.end, deadline)
        assert.equal(phase.actualEnd, null)
        assert.equal(phase.plannedEnd - phase.plannedStart, deadline - start)
      }
      const setup = live.phases.find((s) => s.kind === 'SETUP_DIRECT')
      assert.ok(setup.actualEnd - setup.actualStart < setup.plannedEnd - setup.plannedStart)
      assert.ok(live.phases.find((s) => s.kind === 'MACHINE_RUN').actualStart < setup.plannedEnd)
      const bedButton = b.page.getByRole('button', { name: /CF7-01.*Còn/ }).first()
      await bedButton.click()
      await b.page
        .getByText(/Hoàn tất sớm/)
        .first()
        .waitFor()
      const actualClock = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', timeStyle: 'medium' })
      const interval = [setup.actualStart, setup.actualEnd].map((at) => actualClock.format(at)).join(' – ')
      assert.ok(
        (
          await b.page
            .getByText(/Hoàn tất sớm/)
            .first()
            .innerText()
        ).includes(interval)
      )
      console.info(
        'Setup ms · scheduled / observed',
        setup.plannedEnd - setup.plannedStart,
        setup.actualEnd - setup.actualStart
      )
      if (process.env.CLINICFLOW_SHOTS) await capture(b.page, 'parallel-bed', b.page.getByText(/Hoàn tất sớm/).first())
      await click(b, 'Đóng chi tiết')
      console.info('OK · Hai pha thực tế trên cùng giường, chặn kết thúc máy sớm')
      await step('Hoàn tất Trực tiếp')
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'machine-only', button(c, 'Hoàn tất Chạy máy'))
      await step('Hoàn tất Chạy máy')
      await step('Bắt đầu Thu máy')
      await step('Hoàn tất Thu máy')
      if (summaryReview) {
        const vacate = button(c, 'Đã rời giường · Bắt đầu vệ sinh')
        await vacate.waitFor()
        await capture(c.page, 'ux-vacate', vacate)
      }
      await click(c, 'Đã rời giường · Bắt đầu vệ sinh')
      await button(c, 'Xác nhận sạch').waitFor()
      assert.ok(await button(c, 'Xác nhận sạch').isDisabled())
      if (process.env.CLINICFLOW_SHOTS) await capture(c.page, 'fig-clean', button(c, 'Xác nhận sạch'))
      // On a narrow viewport the list is already hidden while a step is selected.
      // Read the board only after the actual CLEAN transaction has committed.
      const [clean] = await Promise.all([
        c.page.waitForResponse(
          (r) =>
            r.url() === c.origin + '/api/v1/flow' &&
            r.request().method() === 'POST' &&
            r.request().postDataJSON()?.command?.action === 'CLEAN',
          { timeout: 165000 }
        ),
        step('Xác nhận sạch')
      ])
      assert.equal(clean.status(), 200)
      await button(c, 'Xác nhận sạch').waitFor({ state: 'detached' })
      await patient(c).waitFor({ state: 'detached' })
      if (summaryReview) {
        const queue = c.page.getByRole('heading', { name: 'Được phân công' })
        assert.ok(await queue.evaluate((node) => node === document.activeElement))
      }
      assert.equal((await board()).beds.find((d) => d.id === allocation.bed).state, 'READY')
      await click(b, /^Cần nhận/)
      await b.page.getByText('Thời gian thử khác dự kiến').waitFor()
      await click(b, 'Nhận xử lý')
      await b.page.getByText('Đã nhận hết báo cáo.').waitFor()
      assert.equal((await board()).beds.find((d) => d.id === allocation.bed).state, 'READY')
      assert.deepEqual(errors, [])
      console.info('OK · Thu máy, rời giường, đợi đủ thời gian vệ sinh, giường sẵn sàng')
      const { reviewRecords } = await import('./demo/records.mjs')
      await reviewRecords({ station, doctor: a, tech: c, id, click, button, confirm, layout, errors })
      if (dischargeDesk) {
        const { reviewDischargeDesk } = await import('./demo/discharge-desk.mjs')
        await reviewDischargeDesk({
          desk: await station(2),
          restricted: c,
          password: demo.password,
          fixture,
          click,
          layout,
          visit: id
        })
      }
      assert.equal((await board()).beds.find((d) => d.id === allocation.bed).state, 'READY')
      assert.deepEqual(errors, [])
    }
  }
} finally {
  await mobile?.close()
  await browser?.close()
  await demo.close()
}
