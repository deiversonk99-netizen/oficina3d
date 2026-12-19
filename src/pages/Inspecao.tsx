import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Viewer3D, { type Viewer3DHandle } from '../components/Viewer3D'
import { gravar, novoId, useDados } from '../data'
import {
  GRAVIDADES, TIPOS_AVARIA, corGravidade, nomeGravidade,
  type Avaria, type Gravidade, type Inspecao as TInspecao, type ItemCatalogo, type Orcamento,
} from '../data/types'
import { GRUPOS, PECAS, nomePeca } from '../parts/taxonomy'
import type { InfoPeca, Marcador, NomeVista } from '../viewer/CarViewer'
import { brl, dataHora, km, reduzirImagem } from '../util'

const ORDEM: Record<Gravidade, number> = { leve: 1, moderada: 2, grave: 3 }
const VISTAS: [NomeVista, string][] = [
  ['tres_quartos', '3/4'], ['frente', 'Frente'], ['esquerda', 'Esquerda'],
  ['direita', 'Direita'], ['traseira', 'Traseira'], ['topo', 'Topo'],
]

const valorItem = (i: ItemCatalogo) => i.preco + i.maoDeObra
const servicosDaPeca = (cat: ItemCatalogo[], pecaId: string) =>
  cat.filter((i) => i.ativo && (i.pecas.length === 0 || i.pecas.includes(pecaId)))
    .sort((a, b) => Number(b.pecas.length > 0) - Number(a.pecas.length > 0) || a.nome.localeCompare(b.nome))

export default function Inspecao() {
  const { veiculoId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const veiculo = useDados((r) => r.obterVeiculo(veiculoId), [veiculoId])
  const clientes = useDados((r) => r.listarClientes())
  const inspecoes = useDados((r) => r.listarInspecoes(veiculoId), [veiculoId])
  const catalogo = useDados((r) => r.listarCatalogo()) ?? []
  const ajustes = useDados((r) => r.obterMapaModelo(veiculo?.modeloBase ?? ''), [veiculo?.modeloBase])
  const viewer = useRef<Viewer3DHandle>(null)

  const [rascunho, setRascunho] = useState<TInspecao | null>(null)
  const [form, setForm] = useState<Avaria | null>(null)
  const [autoGiro, setAutoGiro] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [aviso, setAviso] = useState('')

  const idParam = params.get('i')
  const inspecao: TInspecao | null = useMemo(() => {
    if (!inspecoes || !veiculo) return null
    if (idParam) return inspecoes.find((i) => i.id === idParam) ?? null
    if (rascunho) return inspecoes.find((i) => i.id === rascunho.id) ?? rascunho
    return inspecoes.find((i) => i.status === 'aberta') ?? inspecoes[0] ?? null
  }, [inspecoes, veiculo, idParam, rascunho])

  const somenteLeitura = inspecao?.status === 'concluida'
  const avarias = useMemo(() => inspecao?.avarias ?? [], [inspecao])

  const estados = useMemo(() => {
    const pior: Record<string, Gravidade> = {}
    for (const a of avarias) if (!pior[a.pecaId] || ORDEM[a.gravidade] > ORDEM[pior[a.pecaId]]) pior[a.pecaId] = a.gravidade
    const out: Record<string, string> = {}
    for (const [p, g] of Object.entries(pior)) out[p] = corGravidade(g)
    if (form) out[form.pecaId] = corGravidade(form.gravidade)
    return out
  }, [avarias, form])

  const marcadores = useMemo<Marcador[]>(() => {
    const l = avarias
      .map((a, i) => ({ a, n: i + 1 }))
      .filter(({ a }) => a.ponto && a.id !== form?.id)
      .map(({ a, n }) => ({ id: a.id, rotulo: String(n), ponto: a.ponto!, cor: corGravidade(a.gravidade) }))
    if (form?.ponto) l.push({ id: form.id, rotulo: '+', ponto: form.ponto, cor: '#2f7bf5' })
    return l
  }, [avarias, form])

  if (!veiculo || !inspecoes) return <div className="pagina"><p className="muted">Carregando…</p></div>
  const cliente = clientes?.find((c) => c.id === veiculo.clienteId)

  const novaInspecao = (): TInspecao => ({
    id: novoId('ins'), veiculoId: veiculo.id, data: new Date().toISOString(), km: veiculo.km,
    status: 'aberta', avarias: [], observacoes: '',
  })

  function iniciarNova() {
    const nova = novaInspecao()
    setRascunho(nova)
    setForm(null)
    params.delete('i')
    setParams(params, { replace: true })
  }

  function aoClicar(info: InfoPeca) {
    if (somenteLeitura || !info.parte) return
    setAutoGiro(false)
    setForm({
      id: novoId('ava'), pecaId: info.parte, pecaNome: nomePeca(info.parte), tipo: 'Amassado', gravidade: 'leve',
      descricao: '', fotos: [], servicosIds: [], ponto: info.ponto, criadoEm: new Date().toISOString(),
    })
  }

  async function salvarAvaria() {
    if (!form) return
    const base = inspecao ?? rascunho ?? novaInspecao()
    const existe = base.avarias.some((a) => a.id === form.id)
    const atual: TInspecao = {
      ...base,
      avarias: existe ? base.avarias.map((a) => (a.id === form.id ? form : a)) : [...base.avarias, form],
    }
    try {
      await gravar(async (r) => {
        await r.salvarInspecao(atual)
        if (veiculo!.status === 'aguardando') await r.salvarVeiculo({ ...veiculo!, status: 'em_inspecao' })
      })
      setRascunho(atual)
      setForm(null)
      setAviso('')
    } catch (e) {
      setAviso((e as Error).message)
    }
  }

  async function excluirAvaria(id: string) {
    if (!inspecao) return
    const atual = { ...inspecao, avarias: inspecao.avarias.filter((a) => a.id !== id) }
    await gravar((r) => r.salvarInspecao(atual))
    setRascunho(atual)
    setForm(null)
  }

  async function gerarOrcamento() {
    if (!inspecao || !viewer.current) return
    setGerando(true)
    setForm(null)
    await new Promise((r) => setTimeout(r, 50))
    const vistas = viewer.current.capturar()
    const itens: Orcamento['itens'] = []
    for (const a of inspecao.avarias) {
      for (const sid of a.servicosIds) {
        const item = catalogo.find((c) => c.id === sid)
        if (!item) continue
        itens.push({
          id: novoId('it'), itemCatalogoId: item.id, avariaId: a.id, tipo: item.tipo,
          descricao: `${item.nome} — ${a.pecaNome}`, pecaId: a.pecaId, qtd: 1, valorUnit: valorItem(item),
        })
      }
    }
    const horas = inspecao.avarias.flatMap((a) => a.servicosIds).reduce((s, id) => s + (catalogo.find((c) => c.id === id)?.tempoHoras ?? 0), 0)
    try {
      const orc = await gravar(async (r) => {
        const o: Orcamento = {
          id: novoId('orc'), numero: await r.proximoNumeroOrcamento(), veiculoId: veiculo!.id, inspecaoId: inspecao.id,
          data: new Date().toISOString(), status: 'em_elaboracao', itens, desconto: 0,
          prazoDias: Math.max(1, Math.ceil(horas / 8)), vistas, observacoes: inspecao.observacoes,
        }
        await r.salvarOrcamento(o)
        await r.salvarInspecao({ ...inspecao, status: 'concluida' })
        return o
      })
      nav(`/orcamentos/${orc.id}`)
    } catch (e) {
      setAviso((e as Error).message)
      setGerando(false)
    }
  }

  const totalAvarias = avarias.reduce(
    (s, a) => s + a.servicosIds.reduce((t, id) => t + (catalogo.find((c) => c.id === id) ? valorItem(catalogo.find((c) => c.id === id)!) : 0), 0), 0)

  return (
    <div className="pagina inspecao">
      <header className="pagina-topo">
        <div>
          <div className="migalha"><Link to="/veiculos">Veículos</Link> / Inspeção 3D</div>
          <h1>{veiculo.marca} {veiculo.modelo} <span className="placa">{veiculo.placa}</span></h1>
          <p className="muted">{cliente?.nome} · {veiculo.ano} · {veiculo.corNome} · {km(veiculo.km)}</p>
        </div>
        <div className="acoes">
          <select
            value={inspecao?.id ?? ''}
            onChange={(e) => { setRascunho(null); setForm(null); setParams(e.target.value ? { i: e.target.value } : {}) }}
          >
            {!inspecao && <option value="">Nenhuma inspeção aberta</option>}
            {rascunho && !inspecoes.some((i) => i.id === rascunho.id) && <option value={rascunho.id}>Nova inspeção (rascunho)</option>}
            {inspecoes.map((i) => (
              <option key={i.id} value={i.id}>{dataHora(i.data)} · {i.status === 'aberta' ? 'aberta' : 'concluída'} · {i.avarias.length} avaria(s)</option>
            ))}
          </select>
          <button className="btn" onClick={iniciarNova}>Nova inspeção</button>
        </div>
      </header>

      <div className="inspecao-grade">
        <section className="palco">
          <Viewer3D
            ref={viewer}
            modeloId={veiculo.modeloBase}
            ajustes={ajustes}
            cor={veiculo.cor}
            estados={estados}
            selecionada={form?.pecaId ?? null}
            marcadores={marcadores}
            autoGiro={autoGiro}
            onClick={aoClicar}
            rotuloHover={(info) => {
              const nome = nomePeca(info.parte ?? '')
              const pior = avarias.filter((a) => a.pecaId === info.parte).sort((a, b) => ORDEM[b.gravidade] - ORDEM[a.gravidade])[0]
              return pior ? `${nome} · avaria ${nomeGravidade(pior.gravidade).toLowerCase()}` : nome
            }}
          />
          <div className="palco-barra">
            {VISTAS.map(([v, r]) => <button key={v} className="chip" onClick={() => viewer.current?.vista(v)}>{r}</button>)}
            <button className={`chip ${autoGiro ? 'ativo' : ''}`} onClick={() => setAutoGiro(!autoGiro)}>⟳ Girar</button>
          </div>
          <div className="palco-legenda">
            {GRAVIDADES.map((g) => <span key={g.id}><i style={{ background: g.cor }} />{g.nome}</span>)}
            <span><i style={{ background: '#2f7bf5' }} />Selecionada</span>
          </div>
          {!form && !somenteLeitura && <div className="palco-dica">Arraste para girar · clique numa peça</div>}
          {gerando && <div className="viewer-status">Capturando vistas e montando o orçamento…</div>}
        </section>

        <aside className="painel">
          {aviso && <div className="alerta">{aviso}</div>}
          {form ? (
            <FormAvaria
              form={form}
              setForm={setForm}
              catalogo={catalogo}
              novo={!avarias.some((a) => a.id === form.id)}
              onSalvar={salvarAvaria}
              onCancelar={() => setForm(null)}
              onExcluir={() => excluirAvaria(form.id)}
              onCapturar={() => setForm({ ...form, fotos: [...form.fotos, viewer.current!.capturarAtual()] })}
            />
          ) : (
            <>
              <div className="painel-topo">
                <h2>Avarias</h2>
                {inspecao && <span className={`tag ${somenteLeitura ? 'cinza' : 'azul'}`}>{somenteLeitura ? 'Concluída' : 'Aberta'}</span>}
              </div>
              {!inspecao && <p className="muted">Clique em qualquer peça do carro para começar uma inspeção.</p>}
              {inspecao && avarias.length === 0 && <p className="muted">Nenhuma avaria registrada. Clique numa peça do carro.</p>}
              <ol className="lista-avarias">
                {avarias.map((a, i) => (
                  <li key={a.id} onClick={() => !somenteLeitura && setForm(a)} className={somenteLeitura ? '' : 'clicavel'}>
                    <span className="num" style={{ background: corGravidade(a.gravidade) }}>{i + 1}</span>
                    <div>
                      <strong>{a.pecaNome}</strong>
                      <div className="muted">{a.tipo} · {nomeGravidade(a.gravidade)}{a.fotos.length ? ` · ${a.fotos.length} foto(s)` : ''}</div>
                      {a.descricao && <div className="desc">{a.descricao}</div>}
                    </div>
                  </li>
                ))}
              </ol>
              {avarias.length > 0 && (
                <div className="total-linha"><span>Valor estimado</span><strong>{brl(totalAvarias)}</strong></div>
              )}
              {inspecao && !somenteLeitura && (
                <label className="campo">
                  <span>Observações da inspeção</span>
                  <textarea
                    rows={2}
                    defaultValue={inspecao.observacoes}
                    onBlur={(e) => {
                      const atual = { ...inspecao, observacoes: e.target.value }
                      setRascunho(atual)
                      if (inspecoes.some((i) => i.id === inspecao.id)) gravar((r) => r.salvarInspecao(atual))
                    }}
                  />
                </label>
              )}
              {inspecao && !somenteLeitura && avarias.length > 0 && (
                <button className="btn primario largo" disabled={gerando} onClick={gerarOrcamento}>Gerar orçamento</button>
              )}
              {somenteLeitura && (
                <p className="muted pequeno">Inspeção concluída. Para registrar novas avarias, clique em “Nova inspeção”.</p>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

function FormAvaria(p: {
  form: Avaria
  setForm: (a: Avaria) => void
  catalogo: ItemCatalogo[]
  novo: boolean
  onSalvar: () => void
  onCancelar: () => void
  onExcluir: () => void
  onCapturar: () => void
}) {
  const { form, setForm } = p
  const sugestoes = servicosDaPeca(p.catalogo, form.pecaId)
  const total = form.servicosIds.reduce((s, id) => s + (p.catalogo.find((c) => c.id === id) ? valorItem(p.catalogo.find((c) => c.id === id)!) : 0), 0)
  const set = (patch: Partial<Avaria>) => setForm({ ...form, ...patch })

  async function anexar(files: FileList | null) {
    if (!files) return
    const novas = await Promise.all([...files].map((f) => reduzirImagem(f)))
    set({ fotos: [...form.fotos, ...novas] })
  }

  return (
    <div className="form-avaria">
      <div className="painel-topo">
        <h2>{p.novo ? 'Registrar avaria' : 'Editar avaria'}</h2>
        <button className="x" onClick={p.onCancelar} aria-label="Fechar">×</button>
      </div>

      <label className="campo">
        <span>Peça identificada</span>
        <select value={form.pecaId} onChange={(e) => set({ pecaId: e.target.value, pecaNome: nomePeca(e.target.value), servicosIds: [] })}>
          {GRUPOS.map((g) => (
            <optgroup key={g} label={g}>
              {PECAS.filter((x) => x.grupo === g).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="campo">
        <span>Nome da peça no orçamento</span>
        <input value={form.pecaNome} onChange={(e) => set({ pecaNome: e.target.value })} />
      </label>

      <div className="campo">
        <span>Tipo de avaria</span>
        <div className="chips">
          {TIPOS_AVARIA.map((t) => <button key={t} className={`chip ${form.tipo === t ? 'ativo' : ''}`} onClick={() => set({ tipo: t })}>{t}</button>)}
        </div>
      </div>

      <div className="campo">
        <span>Gravidade</span>
        <div className="gravidades">
          {GRAVIDADES.map((g) => (
            <button key={g.id} className={form.gravidade === g.id ? 'ativo' : ''} style={{ '--cor': g.cor } as CSSProperties} onClick={() => set({ gravidade: g.id })}>
              {g.nome}
            </button>
          ))}
        </div>
      </div>

      <div className="campo">
        <span>Serviços e peças sugeridos</span>
        <div className="sugestoes">
          {sugestoes.length === 0 && <p className="muted pequeno">Nenhum item do catálogo para esta peça.</p>}
          {sugestoes.map((s) => {
            const marcado = form.servicosIds.includes(s.id)
            return (
              <label key={s.id} className={`sugestao ${marcado ? 'marcada' : ''}`}>
                <input
                  type="checkbox"
                  checked={marcado}
                  onChange={() => set({ servicosIds: marcado ? form.servicosIds.filter((x) => x !== s.id) : [...form.servicosIds, s.id] })}
                />
                <div>
                  <div>{s.nome}{s.tipo === 'peca' && <span className="tag cinza">peça</span>}</div>
                  <div className="muted pequeno">
                    {s.maoDeObra > 0 && `Mão de obra ${brl(s.maoDeObra)}`}{s.preco > 0 && s.maoDeObra > 0 && ' · '}{s.preco > 0 && `${s.tipo === 'peca' ? 'Peça' : 'Material'} ${brl(s.preco)}`}
                    {s.tempoHoras > 0 && ` · ${s.tempoHoras} h`}
                  </div>
                </div>
                <strong>{brl(valorItem(s))}</strong>
              </label>
            )
          })}
        </div>
      </div>

      <label className="campo">
        <span>Descrição</span>
        <textarea rows={2} value={form.descricao} placeholder="Ex.: amassado de 5 cm perto da maçaneta" onChange={(e) => set({ descricao: e.target.value })} />
      </label>

      <div className="campo">
        <span>Fotos da avaria</span>
        <div className="fotos">
          {form.fotos.map((f, i) => (
            <div key={i} className="foto">
              <img src={f} alt={`Foto ${i + 1}`} />
              <button onClick={() => set({ fotos: form.fotos.filter((_, j) => j !== i) })} aria-label="Remover foto">×</button>
            </div>
          ))}
        </div>
        <div className="linha">
          <label className="btn pequeno">
            Enviar foto
            <input type="file" accept="image/*" multiple hidden onChange={(e) => anexar(e.target.files)} />
          </label>
          <button className="btn pequeno" onClick={p.onCapturar}>Capturar vista 3D</button>
        </div>
      </div>

      <div className="total-linha"><span>Valor estimado</span><strong>{brl(total)}</strong></div>
      <div className="linha fim">
        {!p.novo && <button className="btn perigo" onClick={p.onExcluir}>Excluir</button>}
        <span className="espaco" />
        <button className="btn" onClick={p.onCancelar}>Cancelar</button>
        <button className="btn primario" onClick={p.onSalvar}>Salvar avaria</button>
      </div>
    </div>
  )
}
