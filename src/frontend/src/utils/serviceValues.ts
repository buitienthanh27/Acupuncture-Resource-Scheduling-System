const currency = new Intl.NumberFormat('vi-VN')
export const money = (n: string | null) => (n === null ? 'Thiếu giá' : currency.format(BigInt(n)) + ' ₫')
export const at = (text: string) => Date.parse(text + '+07:00')
export const local = (n: number) => new Date(n + 25200000).toISOString().slice(0, 16)
