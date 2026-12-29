export const normalizeSearch = (text: string) =>
  text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd')
export const match = (value: string, key: string) => normalizeSearch(value).includes(normalizeSearch(key))
