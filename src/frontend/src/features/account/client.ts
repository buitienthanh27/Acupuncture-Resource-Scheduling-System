export function clientHeaders(original?:HeadersInit){
  const headers=new Headers(original)
  if(import.meta.env.MODE==='web'){
    headers.set('X-ClinicFlow-Protocol','1')
    headers.set('X-ClinicFlow-Dataset',document.querySelector<HTMLMetaElement>('meta[name="clinicflow-dataset"]')?.content??'')
  }
  return headers
}
