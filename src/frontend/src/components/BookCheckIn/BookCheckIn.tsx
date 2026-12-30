import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect } from 'react'
import { DeskModal } from '../../features/Confirmation'
import type { Session } from '../../features/resources/resources'
import { displayDay, type Book, type Person } from '../../features/intake/web-desk'
import useBookPreview from '../../hooks/useBookPreview'
import s from './BookCheckIn.module.css'

interface Props {
  user: Session
  person: Person
  close(): void
  viewVisit(id: string): void
  review(): void
  accept(book: Extract<Book, { status: 'COMPARE_BOOK' }>): void
}

export default function BookCheckIn({ user, person, close, viewVisit, review, accept }: Props) {
  const { book, error, retry } = useBookPreview(user, person)
  const visitId = book?.status === 'ACTIVE_VISIT' ? book.visitId : undefined
  useEffect(() => {
    if (visitId) viewVisit(visitId)
  }, [visitId, viewVisit])
  const ready = book?.status === 'COMPARE_BOOK'
  return (
    <DeskModal title='Đối chiếu sổ' dismiss={close}>
      <div className={s.identity}>
        <strong>{person.displayName}</strong>
        <span>
          {person.internalCode} ·{' '}
          {person.birthDate ? displayDay(person.birthDate) : (person.birthYear ?? 'Chưa rõ năm sinh')}
          {person.phoneTail && ` · •••• ${person.phoneTail}`}
        </span>
      </div>
      {ready ? (
        <section className={s.order} aria-label='Chỉ định để đối chiếu'>
          <div>
            <strong>Chỉ định trên hồ sơ</strong>
            <span>
              Đã thực hiện {book.completed}/{book.total} buổi
            </span>
          </div>
          <ol>
            {book.services.map((service, i) => (
              <li key={i}>{service}</li>
            ))}
          </ol>
          <p>Chỉ tiếp nhận khi người bệnh có mặt và sổ khớp với chỉ định này.</p>
        </section>
      ) : error ? (
        <p role='alert'>{error}</p>
      ) : book?.status === 'RECHECK_REQUIRED' ? (
        <p role='status'>Chỉ định cần được rà lại. Mở hồ sơ để tiếp nhận chờ kiểm tra.</p>
      ) : (
        <LoadingSkeleton variant='detail' label={visitId ? 'Đang mở lượt đã có…' : 'Đang lấy chỉ định…'} />
      )}
      <footer className={s.actions}>
        <button type='button' onClick={close}>
          Quay lại
        </button>
        {ready && (
          <button type='button' onClick={() => accept(book)}>
            Tiếp nhận theo sổ
          </button>
        )}
        {error && (
          <button type='button' onClick={retry}>
            Thử lại
          </button>
        )}
        {book?.status === 'RECHECK_REQUIRED' && (
          <button type='button' onClick={review}>
            Xem hồ sơ
          </button>
        )}
      </footer>
    </DeskModal>
  )
}
