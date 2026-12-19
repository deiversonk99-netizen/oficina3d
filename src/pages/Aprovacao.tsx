import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import Viewer3D from '../components/Viewer3D'
import { gravar, useDados } from '../data'
import { corGravidade, nomeGravidade, totalOrcamento, type Gravidade } from '../data/types'
import { brl } from '../util'

const ORDEM: Record<Gravidade, number> = { leve: 1, moderada: 2, grave: 3 }

/** Página que o cliente abre no celular. */
export default function Aprovacao() {
  const { id = '' } = useParams()
  const orc = useDados((r) => r.obterOrcamento(id), [id])
  const veiculo = useDados((r) => (orc ? r.obterVeiculo(orc.veiculoId) : Promise.resolve(undefined)), [orc?.veiculoId])
  const clientes = useDados((r) => r.listarClientes()) ?? []
  const inspecao = useDados((r) => (orc?.inspecaoId ? r.obterInspecao(orc.inspecaoId) : Promise.resolve(undefined)), [orc?.inspecaoId])
  const ajustes = useDados((r) => r.obterMapaModelo(veiculo?.modeloBase ?? ''), [veiculo?.modeloBase])
  const estados = useMemo(() => {
    const pior: Record<string, Gravidade> = {}
    for (const a of inspecao?.avarias ?? []) if (!pior[a.pecaId] || ORDEM[a.gravidade] > ORDEM[pior[a.pecaId]]) pior[a.pecaId] = a.gravidade
    return Object.fromEntries(Object.entries(pior).map(([p, g]) => [p, corGravidade(g)]))
  }, [inspecao])
  const marcadores = useMemo(
    () => (inspecao?.avarias ?? []).map((a, i) => ({ a, i })).filter(({ a }) => a.ponto).map(({ a, i }) => ({ id: a.id, rotulo: String(i + 1), ponto: a.ponto!, cor: corGravidade(a.gravidade) })),
    [inspecao],
  )

  if (!orc || !veiculo) return <div className="cliente-pagina"><p className="muted">Carregando orçamento…</p></div>
  const cliente = clientes.find((c) => c.id === veiculo.clienteId)
  const respondido = orc.status === 'aprovado' || orc.status === 'recusado'
  const responder = (s: 'aprovado' | 'recusado') => gravar((r) => r.salvarOrcamento({ ...orc, status: s, respondidoEm: new Date().toISOString() }))

  return (
    <div className="cliente-pagina">
      <header>
        <span className="logo">O3D</span>
        <div><strong>Oficina 3D</strong><small>Orçamento #{orc.numero}</small></div>
      </header>
      <h1>Olá, {cliente?.nome.split(' ')[0]}! Seu orçamento está pronto.</h1>
      <p className="muted">{veiculo.marca} {veiculo.modelo} · {veiculo.placa}</p>
      <div className="cliente-3d">
        <Viewer3D modeloId={veiculo.modeloBase} ajustes={ajustes} cor={veiculo.cor} estados={estados} marcadores={marcadores} autoGiro />
      </div>
      <h2>O que encontramos</h2>
      <ol className="lista-avarias">
        {(inspecao?.avarias ?? []).map((a, i) => (
          <li key={a.id}>
            <span className="num" style={{ background: corGravidade(a.gravidade) }}>{i + 1}</span>
            <div><strong>{a.pecaNome}</strong><div className="muted">{a.tipo} · {nomeGravidade(a.gravidade)}</div>{a.descricao && <div className="desc">{a.descricao}</div>}</div>
          </li>
        ))}
      </ol>
      <h2>Serviços</h2>
      <ul className="itens-cliente">
        {orc.itens.map((i) => <li key={i.id}><span>{i.descricao}{i.qtd > 1 ? ` (x${i.qtd})` : ''}</span><strong>{brl(i.qtd * i.valorUnit)}</strong></li>)}
        {orc.desconto > 0 && <li><span>Desconto</span><strong>– {brl(orc.desconto)}</strong></li>}
      </ul>
      <div className="total-cliente"><span>Total</span><strong>{brl(totalOrcamento(orc))}</strong></div>
      <p className="muted pequeno">Prazo estimado: {orc.prazoDias} dia(s) útil(eis)</p>
      {respondido ? (
        <div className={`resposta ${orc.status}`}>{orc.status === 'aprovado' ? 'Orçamento aprovado. Obrigado! A oficina já foi avisada.' : 'Orçamento recusado. A oficina vai entrar em contato.'}</div>
      ) : (
        <div className="botoes-cliente">
          <button className="btn perigo" onClick={() => responder('recusado')}>Recusar</button>
          <button className="btn primario" onClick={() => responder('aprovado')}>Aprovar orçamento</button>
        </div>
      )}
    </div>
  )
}
