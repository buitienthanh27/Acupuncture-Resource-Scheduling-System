import { describe, expect, it } from 'vitest'
import { identityScan } from '../../src/frontend/src/utils/identityScan'

const today = '2026-12-31'
const sample = '000000000736|000000000|  Trần   An Bình  |29022000|Nữ|Địa chỉ thử|01012024'
describe('OC-07 POS-17 · đầu đọc bàn phím giả lập', () => {
  it('chỉ trả ba trường dùng để đối chiếu, kể cả tên gõ tách dấu và ký tự xuống dòng', () => {
    expect(identityScan(sample.normalize('NFD') + '\r\n', today)).toEqual({
      nationalId: '000000000736',
      displayName: 'Trần An Bình',
      birthDate: '2000-02-29'
    })
    expect(identityScan(sample.replace('|000000000|', '||'), today)?.birthDate).toBe('2000-02-29')
  })
  it.each(['29022001', '00002000', '01011899', '01012027', '31042001', '2000-02-28'])(
    'không diễn giải ngày %s',
    (date) => {
      expect(identityScan(sample.replace('29022000', date), today)).toBeNull()
    }
  )
  it.each([
    '',
    sample.slice(1),
    sample + '|',
    sample.replace('Trần', '<mẫu>'),
    sample.replace('An', '1'),
    sample.replace('000000000|', 'abc|'),
    sample.replace('Địa chỉ thử', 'x'.repeat(1025))
  ])('không nhận chuỗi sai cấu trúc, ca %#', (raw) => {
    expect(identityScan(raw, today)).toBeNull()
  })
})
