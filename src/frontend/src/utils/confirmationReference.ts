// Only a visual reference. Requests always use the complete, server-authorized key.
export default function confirmationReference(key: string) {
  return 'Mã đối chiếu ' + key.slice(-8).toUpperCase()
}
