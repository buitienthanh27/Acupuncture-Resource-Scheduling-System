import { useEffect, useState } from 'react'
import { deskPost } from '../apis/clinical.api'
import type { Session } from '../features/resources/resources'
import { deskProblem, type Book, type Person } from '../features/intake/web-desk'

export default function useBookPreview(user: Session, person: Person) {
  const [attempt, retry] = useState(0)
  const [result, set] = useState<{ attempt: number; book?: Book; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const course = person.course
    if (!course) return
    void deskPost<Book>(
      user,
      'patients/book-preview',
      { patientId: person.id, patientVersion: person.version, courseId: course.id, courseVersion: course.version },
      undefined,
      controller.signal
    )
      .then((book) => {
        if (!controller.signal.aborted) set({ attempt, book })
      })
      .catch((error) => {
        if (!controller.signal.aborted) set({ attempt, error: deskProblem(error) })
      })
    return () => controller.abort()
  }, [user, person, attempt])
  return { ...(result?.attempt === attempt ? result : undefined), retry: () => retry((n) => n + 1) }
}
