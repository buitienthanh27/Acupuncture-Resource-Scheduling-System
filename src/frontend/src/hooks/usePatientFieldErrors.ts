import { useId, useState } from 'react'
import type { PatientDraft } from '../types/patient.type'

// Mirror patientContact and identityFields for early feedback. The server still checks the command.
export function patientFieldErrors(draft: PatientDraft, number: string, today: string) {
  const phone = draft.phone.trim().replace(/[ .()-]/g, '')
  const year = Number(draft.birthYear)
  const lastYear = Number(today.slice(0, 4))
  let birth = ''
  if (!draft.unknown) {
    if (draft.birthDate) {
      if (draft.birthDate < '1900-01-01' || draft.birthDate > today) birth = 'Chọn ngày sinh từ năm 1900 đến hôm nay.'
    } else if (!draft.birthYear) birth = 'Nhập ngày hoặc năm sinh, hoặc chọn “Chưa rõ năm sinh”.'
    else if (!Number.isInteger(year) || year < 1900 || year > lastYear)
      birth = 'Nhập năm sinh từ 1900 đến ' + lastYear + '.'
  }
  return {
    name: draft.displayName.trim() ? '' : 'Nhập họ và tên.',
    phone:
      phone && (!/^\+?\d+$/.test(phone) || phone.length > 20)
        ? 'Kiểm tra số điện thoại. Dùng tối đa 20 ký tự số, dấu + chỉ đặt ở đầu.'
        : '',
    birth,
    number: number && !/^\d{12}$/.test(number) ? 'Nhập đủ 12 chữ số hoặc để trống.' : ''
  }
}

type Field = keyof ReturnType<typeof patientFieldErrors>
export default function usePatientFieldErrors(draft: PatientDraft, number: string, today: string) {
  const prefix = useId()
  const [touched, touch] = useState<Partial<Record<Field, boolean>>>({})
  const errors = patientFieldErrors(draft, number, today)
  function field(key: Field) {
    const invalid = !!touched[key] && !!errors[key]
    return {
      onBlur: () => touch((previous) => ({ ...previous, [key]: true })),
      'aria-invalid': invalid,
      'aria-describedby': invalid ? prefix + key : undefined
    }
  }
  return { field, errors, touched, prefix, invalid: Object.values(errors).some(Boolean) }
}
