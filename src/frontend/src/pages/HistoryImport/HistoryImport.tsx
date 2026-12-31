import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useLayoutEffect, useRef } from 'react'
import { Link, useOutletContext } from 'react-router'
import HistoryDetail from '../../components/HistoryDetail'
import SearchSelect from '../../components/SearchSelect'
import { useConfirmation } from '../../hooks/useConfirmation'
import { IntakeTabs } from '../../features/intake/IntakeTabs'
import { initial, problems, groupFailed } from '../../features/intake/history'
import { useDesk } from '../../features/intake/useDesk'
import { DeskPage } from '../../features/resources/DeskLayout'
import type { Session } from '../../features/resources/resources'
import base from '../../features/resources/Resources.module.css'
import useHistoryImport from '../../hooks/useHistoryImport'
import { EmptyState } from '../../shared/ui/Workspace'
import s from './HistoryImport.module.css'

function ImportForm({ user, expire }: { user: Session; expire(): void }) {
  const {
    role,
    clinical,
    mode,
    file,
    pick,
    preview,
    select,
    filter,
    find,
    error,
    warn,
    view,
    setView,
    visible,
    counts,
    resetSelection,
    mappings,
    marked,
    choose,
    reason,
    why,
    agree,
    accept,
    over,
    ack,
    busy,
    results,
    bulkPkg,
    pkg,
    bulkStatus,
    status,
    bulkEmployee,
    staff,
    groups,
    eligible,
    chosen,
    focus,
    download,
    loadingTemplate,
    editable,
    completed,
    exceeded,
    clear,
    update,
    applyCommon,
    request,
    uncertain
  } = useHistoryImport(user, expire)
  const input = useRef<HTMLInputElement>(null)
  const receipt = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const tabs = {
    all: 'Tất cả',
    pending: clinical ? 'Cần đối chiếu' : 'Có buổi mới',
    errors: 'Cần sửa',
    done: 'Đã xử lý'
  }
  const confirmation = useConfirmation(busy)
  useLayoutEffect(() => {
    if (!busy && (error || uncertain || Object.keys(results).length)) {
      receipt.current?.focus({ preventScroll: true })
      receipt.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [busy, error, uncertain, results])
  useLayoutEffect(() => {
    list.current?.scrollTo(0, 0)
  }, [view, filter, preview])
  const selectedStatus = focus && results[focus.group]
  return (
    <main className={s.page}>
      {!user.position && <IntakeTabs current='history-import' />}
      {confirmation.modal}
      <div className={s.title}>
        <div>
          <h1>Nhập lịch sử điều trị</h1>
          <p>
            {!role.write
              ? 'Chỉ tải mẫu'
              : clinical
                ? 'Đối chiếu chuyên môn'
                : role.lead
                  ? 'Xem trước và duyệt ghi'
                  : 'Xem trước tại quầy'}{' '}
            · Tệp Excel v1
          </p>
        </div>
        {!busy && !user.position && <Link to='/intake'>{preview ? 'Trở về quầy' : 'Bỏ qua bước này'}</Link>}
      </div>
      <div ref={receipt} tabIndex={-1} className={s.receipt}>
        {error && (
          <p className={s.alert} role='alert'>
            {error}
          </p>
        )}
        {uncertain ? (
          <div className={s.alert} role='alert'>
            <strong>Chưa nhận được kết quả {clinical ? 'đối chiếu' : 'ghi lịch sử'}</strong>
            <p>
              Một số nhóm có thể đã được xử lý. Gửi lại đúng {uncertain.data.decisions.length} nhóm đã xác nhận để kiểm
              tra kết quả.
            </p>
            <button disabled={busy} onClick={() => void request(true)}>
              {busy ? 'Đang kiểm tra…' : 'Gửi lại cùng lệnh'}
            </button>
          </div>
        ) : (
          !!Object.keys(results).length && (
            <p className={completed ? s.approved : s.alert} role='status'>
              <strong>
                {clinical ? 'Đã xác minh' : 'Đã ghi'} {completed} / {groups.length} nhóm.
              </strong>
              {counts.errors > 0 && ' Còn ' + counts.errors + ' nhóm cần sửa.'}
              {clinical &&
                role.lead &&
                completed > 0 &&
                ' Bỏ chọn Đối chiếu chuyên môn và xem trước lại tệp để ghi lịch sử.'}
            </p>
          )
        )}
      </div>
      {preview && (
        <div className={s.progress}>
          <strong>
            {clinical ? 'Đã xác minh hoặc đã có' : 'Đã ghi hoặc đã có'} {counts.done}/{groups.length} nhóm ·{' '}
            {Math.round((100 * counts.done) / groups.length)}%
          </strong>
          <span>
            {uncertain ? 'Đang chờ đối chiếu kết quả' : counts.pending + ' nhóm chờ xử lý'} · {counts.errors} cần sửa
          </span>
          <progress aria-label='Tiến độ xử lý' max={groups.length} value={counts.done} />
        </div>
      )}
      <fieldset disabled={busy || !!uncertain} style={{ border: 0, padding: 0, minWidth: 0 }}>
        {role.write && (
          <input
            ref={input}
            hidden
            type='file'
            accept='.xlsx'
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              clear()
              pick(undefined)
              if (!/\.xlsx$/i.test(f.name) || f.size > 10 * 1024 * 1024)
                return warn('Chọn tệp .xlsx tối đa 10 MB. Có thể chia theo bệnh nhân.')
              pick(f)
            }}
          />
        )}
        <div className={preview ? s.bar : s.intro}>
          {!preview && (
            <>
              <h2>{role.write ? 'Đối chiếu trước khi ghi hồ sơ' : 'Mẫu nhập lịch sử'}</h2>
              {role.write && <p>Nhập khi có lịch sử cũ. Có thể bổ sung sau khi phòng khám đã bắt đầu tiếp nhận.</p>}
              <div className={s.data}>
                <div>
                  <strong>Lịch sử · A–P</strong>
                  <p>Từ dòng 7, mỗi người tham gia một lần thực hiện ghi một dòng.</p>
                </div>
                <div>
                  <strong>Hướng dẫn</strong>
                  <p>
                    Dùng mã bệnh nhân nội bộ đã đối chiếu. Giữ số 0 đầu mã và thời gian thực. Dán giá trị, không dán
                    công thức.
                  </p>
                </div>
              </div>
              {role.template && (
                <button
                  type='button'
                  className={role.write ? s.template : base.primary}
                  aria-busy={loadingTemplate}
                  onClick={() => void download('template')}
                >
                  {loadingTemplate ? 'Đang tải mẫu…' : 'Tải mẫu Excel v1'}
                </button>
              )}
            </>
          )}
          {role.clinical && role.write && (
            <label className={s.choice}>
              <input
                type='checkbox'
                checked={clinical}
                onChange={(e) => {
                  clear()
                  mode(e.target.checked)
                }}
              />
              Đối chiếu chuyên môn
            </label>
          )}
          {role.write ? (
            <div className={preview ? s.bar : s.drop}>
              <button onClick={() => input.current?.click()}>{preview ? 'Chọn tệp khác' : 'Chọn tệp Excel'}</button>
              <span>{file?.name ?? 'Tối đa 10 MB · Có thể chia tệp theo bệnh nhân'}</span>
              {file && (
                <button className={base.primary} onClick={() => void request()}>
                  {preview ? 'Đối chiếu lại' : 'Xem trước lịch sử'}
                </button>
              )}
            </div>
          ) : (
            <p>Để xem tệp, cần quyền tải tệp lên và xem trước tại vị trí này.</p>
          )}
        </div>
        {busy && (
          <LoadingSkeleton
            variant='compact'
            label={loadingTemplate ? 'Đang tải mẫu Excel…' : 'Đang kiểm tra từng nhóm…'}
          />
        )}
        {preview && (
          <>
            <div className={s.summary} role='group' aria-label='Lọc theo trạng thái nhóm'>
              {(Object.keys(tabs) as (keyof typeof tabs)[]).map((key) => (
                <button
                  key={key}
                  aria-pressed={view === key}
                  onClick={() => {
                    if (key !== view || filter) {
                      setView(key)
                      find('')
                      resetSelection()
                    }
                  }}
                >
                  {tabs[key]} <strong>{counts[key]}</strong>
                </button>
              ))}
              {counts.errors > 0 && role.errors && (
                <button onClick={() => void download('errors')}>Tải danh sách lỗi</button>
              )}
            </div>
            <div className={s.split}>
              <div className={s.groups}>
                <input
                  type='search'
                  placeholder='Tìm theo mã hoặc tên'
                  aria-label='Lọc hồ sơ nhập'
                  value={filter}
                  onChange={(e) => {
                    find(e.target.value)
                    resetSelection()
                  }}
                />
                <div ref={list} className={s.entries}>
                  {visible.map((g) => {
                    const result = results[g.group]
                    const failed = g.problems.length > 0 || groupFailed(result)
                    return (
                      <button key={g.group} aria-pressed={focus === g} onClick={() => select(g.group)}>
                        <strong>
                          {g.code || 'Thiếu mã'} · {g.name}
                        </strong>
                        <span data-error={failed}>
                          {failed
                            ? 'Cần sửa'
                            : result === 'IMPORTED'
                              ? 'Đã ghi'
                              : result === 'VERIFIED'
                                ? 'Đã xác minh'
                                : !g.pending
                                  ? 'Đã có'
                                  : g.verified
                                    ? 'Đã xác minh'
                                    : 'Chờ chuyên môn'}
                          {marked.includes(g.group) && ' · Đã chọn'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
              {focus ? (
                <div className={s.profile}>
                  {selectedStatus && groupFailed(selectedStatus) && (
                    <p role='alert' className={s.alert}>
                      {problems[selectedStatus] ?? 'Cần đối chiếu lại nhóm này.'}
                    </p>
                  )}
                  {focus.problems.length > 0 && (
                    <p className={s.alert}>Chưa ghi nhóm này. Sửa các dòng trong tệp gốc rồi đối chiếu lại.</p>
                  )}
                  <HistoryDetail
                    status={uncertain ? 'UNKNOWN' : (selectedStatus ?? 'PREVIEW')}
                    key={focus.group}
                    g={focus}
                    preview={preview}
                    mapping={mappings[focus.group] ?? initial(focus)}
                    edit={editable(focus)}
                    update={(m) => update(focus, m)}
                  />
                </div>
              ) : (
                <EmptyState title='Không có hồ sơ khớp bộ lọc.' />
              )}
            </div>
            {(clinical || role.lead) &&
              counts.pending > 0 &&
              visible.some((g) => !g.problems.length && g.pending && !results[g.group]) && (
                <div className={s.actions}>
                  {clinical && (
                    <details>
                      <summary>Đối chiếu chung cho các hồ sơ cùng gói và trạng thái</summary>
                      <p>
                        Chỉ áp dụng trong danh sách đang lọc cho hồ sơ mới có một liệu trình và đã rõ người chính. Kiểm
                        từng nhóm trước khi ký.
                      </p>
                      <div className={s.bar}>
                        <SearchSelect
                          aria-label='Gói đối chiếu chung'
                          value={bulkPkg}
                          onChange={(e) => pkg(e.target.value)}
                        >
                          <option value=''>Chọn gói</option>
                          {preview.packages.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name} · Bản {o.version}
                            </option>
                          ))}
                        </SearchSelect>
                        <select
                          aria-label='Trạng thái chung'
                          value={bulkStatus}
                          onChange={(e) => status(e.target.value)}
                        >
                          <option value=''>Chọn trạng thái</option>
                          <option value='ACTIVE'>Đang điều trị</option>
                          <option value='COMPLETED'>Đã kết thúc</option>
                        </select>
                        <SearchSelect
                          aria-label='Người đối chiếu chung'
                          value={bulkEmployee}
                          onChange={(e) => staff(e.target.value)}
                        >
                          <option value=''>Chọn người đối chiếu</option>
                          {preview.reviewers.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </SearchSelect>
                        <button disabled={!bulkStatus || !bulkPkg || !bulkEmployee} onClick={applyCommon}>
                          Áp dụng để rà soát
                        </button>
                      </div>
                    </details>
                  )}
                  <div className={s.bar}>
                    <button disabled={!eligible.length} onClick={() => choose(eligible.map((g) => g.group))}>
                      Chọn {eligible.length} nhóm đủ điều kiện
                    </button>
                    {focus && eligible.includes(focus) && (
                      <button
                        onClick={() =>
                          choose(
                            marked.includes(focus.group)
                              ? marked.filter((k) => k !== focus.group)
                              : [...marked, focus.group]
                          )
                        }
                      >
                        {marked.includes(focus.group) ? 'Bỏ chọn' : 'Chọn'} {focus.code}
                      </button>
                    )}
                    {!!marked.length && <button onClick={() => choose([])}>Bỏ chọn tất cả</button>}
                  </div>
                  {!!chosen.length && (
                    <>
                      <details>
                        <summary>Đang chọn {chosen.length} nhóm · Xem mã hồ sơ</summary>
                        <p>{chosen.map((g) => g.code).join(', ')}</p>
                      </details>
                      {exceeded && (
                        <label className={s.choice}>
                          <input type='checkbox' checked={over} onChange={(e) => ack(e.target.checked)} />
                          Đã đối chiếu chứng từ cho các buổi vượt tổng
                        </label>
                      )}
                      <label>
                        Lý do xác nhận
                        <input value={reason} maxLength={255} onChange={(e) => why(e.target.value)} />
                      </label>
                      <label className={s.choice}>
                        <input type='checkbox' checked={agree} onChange={(e) => accept(e.target.checked)} />
                        {clinical
                          ? 'Đã kiểm chứng chứng từ, người thực hiện và người chính theo từng buổi'
                          : 'Đã đối chiếu số buổi và xác minh chuyên môn'}
                      </label>
                      <button
                        disabled={!chosen.length || !reason.trim() || !agree || (exceeded && !over)}
                        className={base.primary}
                        onClick={() =>
                          confirmation.ask({
                            title: (clinical ? 'Xác minh ' : 'Ghi lịch sử ') + chosen.length + ' nhóm?',
                            message: clinical
                              ? 'Ghi nhận đối chiếu theo chứng từ. Lịch sử sẽ được nhập ở bước tiếp theo.'
                              : 'Nhập các nhóm đã chọn vào hồ sơ bệnh nhân. ' +
                                (counts.errors
                                  ? counts.errors + ' nhóm lỗi sẽ được giữ lại để sửa.'
                                  : 'Kiểm tra lựa chọn trước khi ghi.'),
                            action: clinical ? 'Xác nhận đối chiếu' : 'Xác nhận ghi',
                            run: () => void request(true)
                          })
                        }
                      >
                        {clinical ? 'Xác minh' : 'Ghi lịch sử'} {chosen.length} nhóm
                      </button>
                    </>
                  )}
                </div>
              )}
          </>
        )}
      </fieldset>
    </main>
  )
}
export default function HistoryImport({ user, title }: { user?: Session; title?: string }) {
  if (user)
    return (
      <div className={base.shell}>
        <header className={base.bar + ' ' + s.stationBar}>
          <strong>ClinicFlow · {title}</strong>
          <Link to='/worklist'>Về công việc</Link>
        </header>
        <ImportForm
          key={JSON.stringify([user.id, user.position, user.employeeId, user.workbook?.slice().sort()])}
          user={user}
          expire={() => {
            window.location.replace('/worklist')
          }}
        />
      </div>
    )
  return import.meta.env.MODE === 'web' ? <HistoryGuide /> : <DeskHistory />
}

function HistoryGuide() {
  const user = useOutletContext<Session>()
  return (
    <DeskPage section='intake' user={user} busy={false} readOnly refresh={() => window.location.reload()}>
      <main className={s.page}>
        <h1>Nhập lịch sử điều trị</h1>
        <p>Hãy chuyển sang Tiếp nhận, Hồ sơ hoặc Bàn khám có quyền nhập lịch sử.</p>
        <Link className={s.back} to='/intake'>
          Trở về quầy
        </Link>
      </main>
    </DeskPage>
  )
}
function DeskHistory() {
  const ui = useDesk()
  const user = ui.space?.user
  return (
    <DeskPage section='intake' user={user} busy={ui.busy} readOnly={false} refresh={ui.reload}>
      {user ? (
        <ImportForm key={user.id} user={user} expire={ui.expire} />
      ) : (
        <main className={s.page}>
          {ui.busy ? (
            <LoadingSkeleton variant='compact' label='Đang mở…' />
          ) : (
            <p role='status'>Cần phiên đăng nhập hợp lệ để nhập lịch sử.</p>
          )}
          <Link to='/intake'>Trở về quầy</Link>
        </main>
      )}
    </DeskPage>
  )
}
