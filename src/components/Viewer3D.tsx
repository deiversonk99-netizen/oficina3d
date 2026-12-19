import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { CarViewer, type InfoPeca, type Marcador, type NomeVista } from '../viewer/CarViewer'
import { modeloPorId, type Atribuicao } from '../viewer/models'
import { nomePeca } from '../parts/taxonomy'

export type Viewer3DHandle = {
  capturar: (vistas?: NomeVista[]) => string[]
  capturarAtual: () => string
  vista: (v: NomeVista) => void
  chaves: () => string[]
}

type Props = {
  modeloId: string
  ajustes?: Record<string, Atribuicao>
  cor?: string
  estados?: Record<string, string>
  selecionada?: string | null
  marcadores?: Marcador[]
  modoChave?: boolean
  segmentacao?: boolean
  autoGiro?: boolean
  rotuloHover?: (info: InfoPeca) => string
  onClick?: (info: InfoPeca) => void
  onCarregado?: (v: CarViewer) => void
  className?: string
}

const Viewer3D = forwardRef<Viewer3DHandle, Props>(function Viewer3D(p, ref) {
  const caixa = useRef<HTMLDivElement>(null)
  const viewer = useRef<CarViewer | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [dica, setDica] = useState<{ x: number; y: number; texto: string } | null>(null)
  const cb = useRef(p)
  cb.current = p

  useEffect(() => {
    const v = new CarViewer(caixa.current!)
    viewer.current = v
    v.onClick = (info) => cb.current.onClick?.(info)
    v.onHover = (info, x, y) => {
      if (!info) return setDica(null)
      const r = caixa.current!.getBoundingClientRect()
      const texto = cb.current.rotuloHover?.(info) ?? (nomePeca(info.parte ?? '') || info.chave)
      setDica({ x: x - r.left, y: y - r.top, texto })
    }
    return () => {
      v.dispose()
      viewer.current = null
    }
  }, [])

  const ajustesJson = JSON.stringify(p.ajustes ?? {})
  useEffect(() => {
    const v = viewer.current!
    setCarregando(true)
    setErro('')
    v.carregar(modeloPorId(p.modeloId), JSON.parse(ajustesJson), cb.current.cor)
      .then(() => {
        const at = cb.current
        v.definirEstados(at.estados ?? {})
        v.definirSelecionada(at.selecionada ?? null)
        v.definirMarcadores(at.marcadores ?? [])
        setCarregando(false)
        at.onCarregado?.(v)
      })
      .catch((e) => {
        console.error(e)
        setErro('Não foi possível carregar o modelo 3D.')
        setCarregando(false)
      })
  }, [p.modeloId, ajustesJson])

  useEffect(() => { if (p.cor) viewer.current?.definirCor(p.cor) }, [p.cor])
  useEffect(() => { viewer.current?.definirEstados(p.estados ?? {}) }, [p.estados])
  useEffect(() => { viewer.current?.definirSelecionada(p.selecionada ?? null) }, [p.selecionada])
  useEffect(() => { viewer.current?.definirMarcadores(p.marcadores ?? []) }, [p.marcadores])
  useEffect(() => { viewer.current?.definirModoChave(!!p.modoChave) }, [p.modoChave])
  useEffect(() => { viewer.current?.definirSegmentacao(!!p.segmentacao) }, [p.segmentacao])
  useEffect(() => { viewer.current?.definirAutoGiro(!!p.autoGiro) }, [p.autoGiro])

  useImperativeHandle(ref, () => ({
    capturar: (vistas) => viewer.current?.capturar(vistas) ?? [],
    capturarAtual: () => viewer.current?.capturarAtual() ?? '',
    vista: (n) => viewer.current?.vista(n),
    chaves: () => viewer.current?.listarChaves() ?? [],
  }))

  return (
    <div className={`viewer ${p.className ?? ''}`} ref={caixa}>
      {carregando && <div className="viewer-status">Carregando modelo 3D…</div>}
      {erro && <div className="viewer-status erro">{erro}</div>}
      {dica && (
        <div className="viewer-tip" style={{ left: dica.x + 14, top: dica.y + 14 }}>
          {dica.texto}
        </div>
      )}
    </div>
  )
})

export default Viewer3D
