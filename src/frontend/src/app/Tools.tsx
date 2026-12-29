import { useEffect, useState } from 'react'
import mark from './mark.svg'
import s from '../Tools.module.css'

const folders = { program: 'Chương trình', data: 'Dữ liệu', backup: 'Sao lưu' }
type Folder = keyof typeof folders
type Report = {
  windows: boolean
  service: boolean | null
  postgres: boolean
  sql: boolean
  tables: number
  conflict: boolean
  dirs: Partial<Record<Folder, { name: string; failed?: boolean; free?: number; existing?: boolean; empty?: boolean }>>
  selection: string | null
  verified: { at: number; size: number; format: string } | null
}
type Result = Promise<Report | { error: true }>
declare global {
  interface Window {
    clinicTools: { check: () => Result; choose: (item: Folder | 'archive') => Result; verify: () => Result }
  }
}
const modes = ['Cài đặt', 'Bảo trì', 'Khôi phục']
const titles = ['Kiểm tra máy trước khi cài đặt', 'Kiểm tra trước khi bảo trì', 'Kiểm tra bản sao trước khi khôi phục']
const actions = ['Nâng cấp', 'Gỡ ứng dụng', 'Cài lại']
const instructions = [
  'Đóng ca và xác minh bản sao trước khi thay phiên bản. Giữ bộ cài cũ để quay lui khi cần.',
  'Chỉ gỡ thành phần chương trình. Giữ thư mục dữ liệu, cấu hình, bản sao, WAL và khóa riêng.',
  'Kiểm tra dấu nhận diện bộ dữ liệu và dịch vụ cũ. Dừng cài mới nếu đã có dữ liệu.'
]
function size(n: number) {
  return (n / 1073741824).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' GB'
}
export function Tools() {
  const [mode, select] = useState(0)
  const [action, change] = useState(0)
  const [report, show] = useState<Report>()
  const [busy, setBusy] = useState(true)
  const [error, warn] = useState(false)
  async function run(work: () => Result) {
    setBusy(true)
    warn(false)
    try {
      const next = await work()
      if ('error' in next) throw Error()
      show(next)
    } catch {
      warn(true)
      show(undefined)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void run(() => window.clinicTools.check())
  }, [])
  const choose = (key: Folder | 'archive') => void run(() => window.clinicTools.choose(key))
  function row(key: Folder) {
    const info = report?.dirs[key]
    return (
      <div key={key} className={s.row}>
        <div>
          <b>{folders[key]}</b>
          <small>{info?.name ?? 'Chưa chọn thư mục'}</small>
          {info && (
            <small>
              {info.failed
                ? 'Không truy cập được'
                : size(info.free ?? 0) +
                  ' còn trống · ' +
                  (info.existing ? 'Đã có dữ liệu' : info.empty ? 'Thư mục trống' : 'Đã có tệp')}
            </small>
          )}
        </div>
        <button disabled={busy} onClick={() => choose(key)} aria-label={'Chọn thư mục ' + folders[key]}>
          Chọn…
        </button>
      </div>
    )
  }
  const check = report?.verified
  const source = (
    <section>
      <h2>Bản sao tại máy</h2>
      <div className={s.row}>
        <div>
          <b>Tệp kê khai</b>
          <small>{report?.selection ?? 'Chọn bản sao theo bộ dữ liệu'}</small>
        </div>
        <button disabled={busy} onClick={() => choose('archive')}>
          Chọn tệp…
        </button>
      </div>
      <p>Chủ phòng khám chọn khóa giải mã trên thiết bị riêng. Khóa không được lưu vào hồ sơ ứng dụng.</p>
      <button
        className={s.primary}
        disabled={busy || !report?.selection || !report.dirs.data?.existing}
        onClick={() => void run(() => window.clinicTools.verify())}
      >
        Mở khóa và kiểm tra
      </button>
      {check && (
        <p role='status'>
          Đã xác minh mã bộ dữ liệu và tính toàn vẹn bản sao{' '}
          {check.format === 'CLINICFLOW-BASE-1' ? 'vật lý' : 'bổ sung'} ngày{' '}
          {new Date(check.at).toLocaleString('vi-VN')}.
        </p>
      )}
    </section>
  )
  return (
    <div className={s.shell}>
      <header>
        <img width='33' src={mark} alt='' />
        ClinicFlow <span>Công cụ Windows</span>
        <nav>
          {modes.map((name, i) => (
            <button key={name} aria-pressed={i === mode} onClick={() => select(i)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <div className={s.row}>
          <h1>{titles[mode]}</h1>
          <button disabled={busy} onClick={() => void run(() => window.clinicTools.check())}>
            {busy ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
          </button>
        </div>
        {error && <p role='alert'>Chưa xác minh được. Kiểm tra quyền truy cập, bộ dữ liệu, tệp và khóa rồi thử lại.</p>}
        {mode === 1 && (
          <div className={s.actions}>
            {actions.map((name, i) => (
              <button aria-pressed={action === i} key={name} onClick={() => change(i)}>
                {name}
              </button>
            ))}
            <p>{instructions[action]}</p>
          </div>
        )}
        <div className={s.grid}>
          <section>
            <h2>{mode === 2 ? 'Bộ dữ liệu đích' : 'Thư mục trên máy'}</h2>
            {mode === 2 ? row('data') : (Object.keys(folders) as Folder[]).map(row)}
            {report?.conflict && <p className={s.notice}>Các thư mục phải tách biệt, không được lồng nhau.</p>}
            {mode === 0 && report?.dirs.data && !report.dirs.data.empty && (
              <p className={s.notice}>Dừng cài mới. Kiểm tra thư mục trong Bảo trì trước khi tiếp tục.</p>
            )}
            {mode === 2 && (
              <>
                <p>Cần bản sao vật lý và chuỗi WAL phù hợp để phục hồi đến thời điểm đã chọn.</p>
                <div className={s.row}>
                  Mất dữ liệu (RPO)<b>Chưa đo</b>
                </div>
                <div className={s.row}>
                  Vận hành lại (RTO)<b>Chưa đo</b>
                </div>
              </>
            )}
          </section>
          {mode === 0 ? (
            <section>
              <h2>Điều kiện cài đặt</h2>
              {report && (
                <>
                  <div className={s.row}>
                    Windows 11 x64<b>{report.windows ? 'Đạt' : 'Kiểm tra lại'}</b>
                  </div>
                  <div className={s.row}>
                    Bộ công cụ PostgreSQL 18<b>{report.postgres ? 'Có tệp' : 'Thiếu tệp'}</b>
                  </div>
                  <div className={s.row}>
                    Dịch vụ ClinicFlowPG18
                    <b>{report.service === null ? 'Chưa rõ' : report.service ? 'Đã tồn tại' : 'Chưa đăng ký'}</b>
                  </div>
                  <div className={s.row}>
                    Lược đồ trong bộ cài<b>{report.sql ? report.tables + ' bảng' : 'Thiếu tệp SQL'}</b>
                  </div>
                  <p>Kiểm tra tệp định nghĩa bảng tại máy. Chưa khởi tạo cơ sở dữ liệu.</p>
                </>
              )}
            </section>
          ) : (
            source
          )}
        </div>
        <p className={s.notice} role='status'>
          Chỉ kiểm tra · Chưa ghi thay đổi lên máy hay cơ sở dữ liệu.{' '}
          {mode === 2 ? 'Sau phục hồi, cần đối chiếu tại quầy trước khi mở lại.' : ''}
        </p>
      </main>
    </div>
  )
}
