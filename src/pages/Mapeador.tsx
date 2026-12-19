import { useEffect, useMemo, useRef, useState } from 'react'
import Viewer3D, { type Viewer3DHandle } from '../components/Viewer3D'
import { gravar, useDados } from '../data'
import { GRUPOS, PECAS, nomePeca } from '../parts/taxonomy'
import { MODELOS, modeloPorId, type Atribuicao } from '../viewer/models'

const BASES_LADO = [...new Set(PECAS.filter((p) => p.id.endsWith('_esq')).map((p) => p.id.slice(0, -4)))]

const descrever = (a: Atribuicao) =>
  a === 'auto' ? 'Dividir por região (automático)'
    : a === 'ignorar' ? 'Não clicável'
      : a.startsWith('lado:') ? `Dividir por lado: ${nomePeca(a.slice(5) + '_esq').replace(/ esquerd[oa]$/, '')}`
        : nomePeca(a)

function SeletorAtribuicao({ valor, onChange }: { valor: Atribuicao; onChange: (a: Atribuicao) => void }) {
  return (
    <select value={valor} onChange={(e) => onChange(e.target.value)}>
      <optgroup label="Especial">
        <option value="auto">Dividir por região (automático)</option>
        <option value="ignorar">Não clicável (interior, motor…)</option>
      </optgroup>
      <optgroup label="Dividir por lado (esq./dir.)">
        {BASES_LADO.map((b) => <option key={b} value={`lado:${b}`}>{nomePeca(b + '_esq').replace(/ esquerd[oa]$/, '')} (esq./dir.)</option>)}
      </optgroup>
      {GRUPOS.map((g) => (
        <optgroup key={g} label={g}>
          {PECAS.filter((p) => p.grupo === g).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </optgroup>
      ))}
    </select>
  )
}

export default function Mapeador() {
  const [modeloId, setModeloId] = useState(MODELOS[0].id)
  const modelo = modeloPorId(modeloId)
  const salvos = useDados((r) => r.obterMapaModelo(modeloId), [modeloId])
  const [ajustes, setAjustes] = useState<Record<string, Atribuicao>>({})
  const [chaves, setChaves] = useState<string[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [segmentacao, setSegmentacao] = useState(true)
  const [filtro, setFiltro] = useState('')
  const [salvo, setSalvo] = useState(false)
  const viewer = useRef<Viewer3DHandle>(null)
  const itemSel = useRef<HTMLLIElement>(null)

  useEffect(() => { if (salvos) setAjustes(salvos) }, [salvos])
  useEffect(() => { itemSel.current?.scrollIntoView({ block: 'nearest' }) }, [sel])

  const efetivo = (k: string): Atribuicao => ajustes[k] ?? modelo.mapa[k] ?? modelo.padrao
  const mudou = JSON.stringify(ajustes) !== JSON.stringify(salvos ?? {})
  const lista = useMemo(() => {
    const q = filtro.toLowerCase()
    return chaves.filter((k) => !q || k.toLowerCase().includes(q) || descrever(ajustes[k] ?? modelo.mapa[k] ?? modelo.padrao).toLowerCase().includes(q))
  }, [chaves, filtro, ajustes, modelo])
  const clicaveis = chaves.filter((k) => efetivo(k) !== 'ignorar').length

  function definir(k: string, a: Atribuicao) {
    const padrao = modelo.mapa[k] ?? modelo.padrao
    const novo = { ...ajustes }
    if (a === padrao) delete novo[k]
    else novo[k] = a
    setAjustes(novo)
    setSalvo(false)
  }

  return (
    <div className="pagina mapeador">
      <header className="pagina-topo">
        <div>
          <h1>Mapeador de peças</h1>
          <p className="muted">Diga ao sistema qual peça é cada objeto do arquivo 3D. Roda no navegador, sem Blender.</p>
        </div>
        <div className="acoes">
          <select value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
            {MODELOS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
          <button className="btn" disabled={Object.keys(ajustes).length === 0} onClick={() => { setAjustes({}); setSalvo(false) }}>Restaurar padrão</button>
          <button className="btn primario" disabled={!mudou} onClick={async () => { await gravar((r) => r.salvarMapaModelo(modeloId, ajustes)); setSalvo(true) }}>
            {salvo && !mudou ? 'Salvo' : 'Salvar mapa'}
          </button>
        </div>
      </header>

      <div className="inspecao-grade">
        <section className="palco">
          <Viewer3D
            ref={viewer}
            modeloId={modeloId}
            ajustes={ajustes}
            modoChave
            segmentacao={segmentacao}
            selecionada={sel}
            onClick={(info) => setSel(info.chave)}
            onCarregado={(v) => setChaves(v.listarChaves())}
            rotuloHover={(info) => `${info.chave} → ${info.parte ? nomePeca(info.parte) : 'não clicável'}`}
          />
          <div className="palco-barra">
            <button className={`chip ${segmentacao ? 'ativo' : ''}`} onClick={() => setSegmentacao(!segmentacao)}>Ver segmentação por cor</button>
          </div>
          <div className="palco-dica">Clique num objeto do carro para escolher a peça dele</div>
        </section>

        <aside className="painel">
          {sel && (
            <div className="cartao destaque">
              <div className="muted pequeno">Objeto selecionado</div>
              <strong className="mono">{sel}</strong>
              <label className="campo">
                <span>Peça</span>
                <SeletorAtribuicao valor={efetivo(sel)} onChange={(a) => definir(sel, a)} />
              </label>
            </div>
          )}
          <div className="painel-topo">
            <h2>Objetos do arquivo</h2>
            <span className="muted pequeno">{clicaveis} de {chaves.length} clicáveis</span>
          </div>
          <input className="busca" placeholder="Filtrar" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          <ul className="lista-objetos">
            {lista.map((k) => {
              const a = efetivo(k)
              return (
                <li key={k} ref={k === sel ? itemSel : undefined} className={`${k === sel ? 'sel' : ''} ${a === 'ignorar' ? 'apagado' : ''}`} onClick={() => setSel(k)}>
                  <span className="mono">{k}</span>
                  <small>{descrever(a)}{ajustes[k] !== undefined && ' · ajustado'}</small>
                </li>
              )
            })}
          </ul>
          <div className="licenca">
            <strong>Modelo:</strong> {modelo.credito}. Licença <a href={modelo.licencaUrl} target="_blank" rel="noreferrer">{modelo.licenca}</a> · <a href={modelo.fonteUrl} target="_blank" rel="noreferrer">fonte</a>
          </div>
        </aside>
      </div>
    </div>
  )
}
