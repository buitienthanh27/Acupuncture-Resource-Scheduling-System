// Browser handoff only. A click never proves that the file was saved.
export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  try {
    link.href = url
    link.download = filename
    link.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}
