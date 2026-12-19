export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const dataCurta = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—')
export const dataHora = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
export const km = (v: number) => `${v.toLocaleString('pt-BR')} km`

/** Reduz uma foto para caber no armazenamento local (JPEG ~1000 px). */
export function reduzirImagem(arquivo: File, max = 1000): Promise<string> {
  return new Promise((ok, erro) => {
    const img = new Image()
    img.onload = () => {
      const esc = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * esc)
      c.height = Math.round(img.height * esc)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      ok(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = erro
    img.src = URL.createObjectURL(arquivo)
  })
}
