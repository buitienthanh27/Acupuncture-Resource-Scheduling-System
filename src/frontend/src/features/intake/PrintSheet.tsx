import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { IntakeTabs } from './IntakeTabs'
import { DeskPage } from '../resources/DeskLayout'
import { paperSheet } from '../../apis/paper.api'
import type { Session } from '../resources/resources'
import { DeskModal } from '../Confirmation'
import base from '../resources/Resources.module.css'
import desk from '../account/Desk.module.css'
import s from './Paper.module.css'

declare global {
  interface Window {
    clinicPaper?: { printBlank(copies: number): Promise<string> }
  }
}
type Sheet = { format: 'A4'; template: 'CLINICFLOW-PAPER-1'; lines: number }

function Blank({ sheet }: { sheet: Sheet }) {
  return (
    <article className={s.paper} aria-label='Mẫu phiếu trắng'>
      <div>
        <b>ClinicFlow</b>
        <span>Mã phiếu .....................................</span>
      </div>
      <h2>Phiếu ghi nhận điều trị dự phòng</h2>
      <div>
        <span>Ngày ........ / ........ / ............</span>
        <span>Ca ...................................</span>
        <span>Đợt ............</span>
        <span>Buổi ............</span>
      </div>
      <div>
        <span>Mã bệnh nhân ................................</span>
        <span>Họ tên .........................................................................</span>
      </div>
      <div>
        <span>Mã bệnh .....................</span>
        <span>Căn cứ chuyên môn ................................................................................</span>
      </div>
      <p>
        Chỉ định
        ..................................................................................................................................................................
      </p>
      <table>
        <thead>
          <tr>
            {['STT', 'Thủ thuật', 'Từ – đến', 'Giường / máy', 'Nhân viên và vai trò', 'Gián đoạn / kết quả'].map(
              (h) => (
                <th key={h}>{h}</th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: sheet.lines }, (_, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td />
              <td />
              <td />
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <p>Ghi giờ làm thực tế và tất cả nhân viên tham gia. Đánh dấu người chính khi có nhiều người.</p>
      <div>
        <b>Kết quả buổi</b>
        <span>□ Hoàn tất</span>
        <span>□ Gián đoạn tính buổi</span>
        <span>□ Bảo lưu</span>
      </div>
      <p>
        Ghi chú
        ...................................................................................................................................................................
      </p>
      <div className={s.sign}>
        <b>Người ghi nhận</b>
        <b>Người xác nhận chuyên môn</b>
      </div>
      <div>
        <span>□ Đã đối chiếu</span>
        <span>□ Đã nhập bù</span>
        <span>Giờ ............. Ngày ...... / ...... / ..........</span>
      </div>
      <div>
        <span>Người nhập ..........................................................</span>
        <small>{sheet.template}</small>
      </div>
    </article>
  )
}

export function PrintSheet({ station }: { station?: Session } = {}) {
  const deskUser = useOutletContext<Session>()
  const user = station ?? deskUser
  const [sheet, set] = useState<Sheet>()
  const [count, copies] = useState('1'),
    [revision, reload] = useState(0)
  const [busy, working] = useState(false),
    [failed, fail] = useState(false),
    [error, issue] = useState(false)
  const [notice, tell] = useState(''),
    [zoom, scale] = useState(false)
  const running = useRef(false)
  useEffect(() => {
    let live = true
    set(undefined)
    issue(false)
    void paperSheet<Sheet>(user)
      .then((v) => {
        if (live) set(v)
      })
      .catch(() => {
        if (live) issue(true)
      })
    return () => {
      live = false
    }
  }, [revision, user])
  async function print() {
    const amount = Number(count)
    if (!sheet || !Number.isInteger(amount) || amount < 1 || amount > 100 || running.current) return
    running.current = true
    working(true)
    fail(false)
    tell('')
    try {
      const latest = await paperSheet<Sheet>(user)
      if (latest.template !== sheet.template || latest.lines !== sheet.lines) {
        reload((n) => n + 1)
        tell('Mẫu đã đổi. Kiểm tra lại trước khi in.')
        return
      }
      if (!window.clinicPaper) {
        window.print()
        tell('Kiểm tra số bản và kết quả trong hộp thoại in.')
        return
      }
      const result = await window.clinicPaper.printBlank(amount)
      if (result === 'sent') tell('Đã gửi lệnh in. Kiểm tra phiếu tại máy in.')
      else if (result === 'cancelled') tell('Đã hủy lệnh in.')
      else fail(true)
    } catch {
      fail(true)
    } finally {
      running.current = false
      working(false)
    }
  }
  const content = (
    <>
      <main data-station={!!station} className={s.workspace} data-zoom={zoom}>
        {!station && <IntakeTabs current='print-sheet' />}
        <section className={s.settings}>
          <h1>Phiếu dự phòng</h1>
          {(!station || user.paper?.includes('PAPER_PREVIEW')) && (
            <Link to={station ? '/worklist?paper=backfill' : '/intake/backfill'}>Nhập bù từ phiếu giấy</Link>
          )}
          <p>Khi hoạt động trở lại, đối chiếu từng phiếu trước khi nhập bù để tránh tính trùng.</p>
          {error ? (
            <p role='alert'>Chưa thể lấy mẫu phiếu. Kiểm tra quyền và tải lại.</p>
          ) : !sheet ? (
            <LoadingSkeleton variant='form' label='Đang lấy mẫu…' />
          ) : (
            <>
              <form
                className={desk.form}
                onSubmit={(e) => {
                  e.preventDefault()
                  void print()
                }}
              >
                {window.clinicPaper ? (
                  <label>
                    Số bản in
                    <input
                      type='number'
                      min='1'
                      max='100'
                      required
                      value={count}
                      disabled={busy}
                      onChange={(e) => copies(e.target.value)}
                    />
                  </label>
                ) : (
                  <small>Chọn số bản trong hộp thoại in.</small>
                )}
                <button className={base.primary} disabled={busy}>
                  {busy ? 'Đang mở hộp thoại…' : 'In phiếu A4'}
                </button>
                <button type='button' onClick={() => scale((v) => !v)} aria-pressed={zoom}>
                  {zoom ? 'Thu gọn mẫu' : 'Phóng to mẫu'}
                </button>
              </form>
              {notice && <p role='status'>{notice}</p>}
              <small>Khổ A4 dọc · Đen trắng · Không tạo lượt khi in</small>
            </>
          )}
        </section>
        {sheet && (
          <div className={s.preview} tabIndex={0}>
            <Blank sheet={sheet} />
          </div>
        )}
      </main>
      {failed && (
        <DeskModal title='Chưa in được phiếu' dismiss={() => fail(false)}>
          <div className={desk.once}>
            <p>Kiểm tra máy in, giấy và kết nối tại quầy. Số bản đã chọn được giữ nguyên.</p>
            <div className={desk.actions}>
              <button onClick={() => fail(false)}>Đóng</button>
              <button onClick={() => void print()}>Thử in lại</button>
            </div>
          </div>
        </DeskModal>
      )}
    </>
  )
  return station ? (
    content
  ) : (
    <DeskPage section='intake' user={user} readOnly={false} busy={busy} refresh={() => reload((n) => n + 1)}>
      {content}
    </DeskPage>
  )
}
