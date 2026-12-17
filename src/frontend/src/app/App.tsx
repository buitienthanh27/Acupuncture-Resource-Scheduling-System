import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import { useConnection } from '../shared/api/use-connection'
import mark from './mark.svg'
import styles from './App.module.css'

const messages = {
  checking: ['Đang kết nối', 'ClinicFlow đang kiểm tra dịch vụ trên máy này.'],
  connected: ['Đã kết nối', 'Dịch vụ trên máy đã phản hồi.'],
  unavailable: ['Chưa thể kết nối', <>Dịch vụ trên máy chưa phản hồi. <br />Hãy thử kết nối lại.</>],
  retrying: ['Đang kết nối lại', <>ClinicFlow đang thử kết nối lại <br />với dịch vụ trên máy.</>],
} as const

function Indicator({ status }: { status: keyof typeof messages }) {
  if (status === 'checking' || status === 'retrying') return <span className={styles.spinner} />
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {status === 'connected'
        ? <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>
        : <path d="M10.3 4.2a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v5m0 3v.1" />}
    </svg>
  )
}

export function App() {
  const { status, retry } = useConnection()
  const [title, description] = messages[status]
  const retrying = status === 'retrying'

  return (
    <main className={styles.shell} data-connection={status}>
      <div className={styles.panel}>
        <header className={styles.brand}>
          <img src={mark} alt="" width="24" height="24" />
          ClinicFlow
        </header>
        <section className={styles.connection}>
          <div className={styles.indicator} aria-hidden="true">
            <Indicator status={status} />
          </div>
          <div role="status" aria-atomic="true">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <div className={styles.action}>
            {(status === 'unavailable' || retrying) && (
              <button type="button" onClick={retry} aria-disabled={retrying} aria-busy={retrying}>
                {retrying ? <span className={styles.spinner} aria-hidden="true" /> : (
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10a8 8 0 1 0-.8 6M20 4v6h-6" />
                  </svg>
                )}
                {retrying ? 'Đang thử lại' : 'Thử lại'}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
