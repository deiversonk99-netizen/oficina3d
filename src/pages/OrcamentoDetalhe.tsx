import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { gravar, novoId, useDados } from '../data'
import { STATUS_ORCAMENTO, corGravidade, nomeGravidade, totalOrcamento, type Orcamento, type StatusOrcamento } from '../data/types'
import { brl, dataCurta, dataHora, km } from '../util'

export default function OrcamentoDetalhe() {
  const { id = '' } = useParams()
  const orc = useDados((r) => r.obterOrcamento(id), [id])
  const veiculo = useDados((r) => (orc ? r.obterVeiculo(orc.veiculoId) : Promise.resolve(undefined)), [orc?.veiculoId])
  const clientes = useDados((r) => r.listarClientes()) ?? []
  const catalogo = useDados((r) => r.listarCatalogo()) ?? []
  const inspecao = useDados((r) => (orc?.inspecaoId ? r.obterInspecao(orc.inspecaoId) : Promise.resolve(undefined)), [orc?.inspecaoId])
  const [copiado, setCopiado] = useState(false)
  const [adicionar, setAdicionar] = useState('')

  if (!orc) return <div className="pagina"><p className="muted">Carregando…</p></div>
  const cliente = clientes.find((c) => c.id === veiculo?.clienteId)
  const editavel = orc.status === 'em_elaboracao'
  const salvar = (patch: Partial<Orcamento>) => gravar((r) => r.salvarOrcamento({ ...orc, ...patch }))
  const status = (s: StatusOrcamento, extra: Partial<Orcamento> = {}) => salvar({ status: s, ...extra })
  const subtotal = orc.itens.reduce((s, i) => s + i.qtd * i.valorUnit, 0)
  const link = `${location.origin}/aprovacao/${orc.id}`

  function adicionarItem(itemId: string) {
    const c = catalogo.find((x) => x.id === itemId)
    if (!c) return
    salvar({ itens: [...orc!.itens, { id: novoId('it'), itemCatalogoId: c.id, tipo: c.tipo, descricao: c.nome, qtd: 1, valorUnit: c.preco + c.maoDeObra }] })
    setAdicionar('')
  }

  return (
    <div className="pagina orcamento">
      <header className="pagina-topo nao-imprimir">
        <div>
          <div className="migalha"><Link to="/orcamentos">Orçamentos</Link> / #{orc.numero}</div>
          <h1>Orçamento #{orc.numero} <span className={`tag so-${orc.status}`}>{STATUS_ORCAMENTO[orc.status]}</span></h1>
        </div>
        <div className="acoes">
          <button className="btn" onClick={() => window.print()}>Baixar PDF</button>
          {orc.status === 'em_elaboracao' && <button className="btn primario" onClick={() => status('aguardando', { enviadoEm: new Date().toISOString() })}>Marcar como enviado</button>}
          {orc.status === 'aguardando' && (
            <>
              <button className="btn" onClick={() => status('em_elaboracao')}>Voltar para edição</button>
              <button className="btn perigo" onClick={() => status('recusado', { respondidoEm: new Date().toISOString() })}>Recusado</button>
              <button className="btn primario" onClick={() => status('aprovado', { respondidoEm: new Date().toISOString() })}>Aprovado</button>
            </>
          )}
        </div>
      </header>

      {orc.status !== 'em_elaboracao' && (
        <div className="cartao link-cliente nao-imprimir">
          <div>
            <strong>Página do cliente</strong>
            <div className="muted pequeno">O cliente vê o carro em 3D, o que foi encontrado e responde Aprovar ou Recusar. Por enquanto funciona só neste navegador (sem banco de dados).</div>
          </div>
          <div className="linha">
            <a className="btn" href={`/aprovacao/${orc.id}`} target="_blank" rel="noreferrer">Abrir página do cliente</a>
            <button className="btn" onClick={() => { navigator.clipboard?.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1500) }}>{copiado ? 'Copiado' : 'Copiar link'}</button>
            {cliente && <a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/55${cliente.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${cliente.nome.split(' ')[0]}, seu orçamento está pronto: ${link}`)}`}>WhatsApp</a>}
          </div>
        </div>
      )}

      <article className="doc-orcamento cartao">
        <div className="doc-cabecalho">
          <div>
            <div className="logo grande">O3D</div>
          </div>
          <div className="doc-titulo">
            <h2>Orçamento nº {orc.numero}</h2>
            <div className="muted">Emitido em {dataCurta(orc.data)} · validade de 15 dias</div>
          </div>
        </div>
        <div className="doc-dados">
          <div><span>Cliente</span><strong>{cliente?.nome}</strong><small>{cliente?.telefone}</small></div>
          <div><span>Veículo</span><strong>{veiculo?.marca} {veiculo?.modelo}</strong><small>{veiculo?.placa} · {veiculo?.ano} · {veiculo?.corNome}</small></div>
          <div><span>Quilometragem</span><strong>{veiculo ? km(inspecao?.km ?? veiculo.km) : ''}</strong><small>Inspeção {dataHora(inspecao?.data)}</small></div>
          <div><span>Prazo estimado</span><strong>
            {editavel ? <input className="inline curto" type="number" min={1} value={orc.prazoDias} onChange={(e) => salvar({ prazoDias: Number(e.target.value) })} /> : orc.prazoDias} dia(s) útil(eis)
          </strong></div>
        </div>

        {orc.vistas.length > 0 && (
          <>
            <h3>Vistas do veículo com as avarias marcadas</h3>
            <div className="vistas">{orc.vistas.map((v, i) => <img key={i} src={v} alt={`Vista ${i + 1}`} />)}</div>
          </>
        )}

        {inspecao && inspecao.avarias.length > 0 && (
          <>
            <h3>O que foi encontrado</h3>
            <ol className="avarias-doc">
              {inspecao.avarias.map((a) => (
                <li key={a.id}>
                  <span className="num" style={{ background: corGravidade(a.gravidade) }} />
                  <div>
                    <strong>{a.pecaNome}</strong> · {a.tipo} · {nomeGravidade(a.gravidade)}
                    {a.descricao && <div className="muted">{a.descricao}</div>}
                    {a.fotos.length > 0 && <div className="fotos-doc">{a.fotos.map((f, i) => <img key={i} src={f} alt="" />)}</div>}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        <h3>Serviços e peças</h3>
        <table className="tabela itens">
          <thead><tr><th>Descrição</th><th>Tipo</th><th className="num">Qtd</th><th className="num">Valor unit.</th><th className="num">Total</th>{editavel && <th className="nao-imprimir" />}</tr></thead>
          <tbody>
            {orc.itens.map((i) => {
              const muda = (p: Partial<typeof i>) => salvar({ itens: orc.itens.map((x) => (x.id === i.id ? { ...x, ...p } : x)) })
              return (
                <tr key={i.id}>
                  <td>{editavel ? <input className="inline largo" value={i.descricao} onChange={(e) => muda({ descricao: e.target.value })} /> : i.descricao}</td>
                  <td>{i.tipo === 'peca' ? 'Peça' : 'Serviço'}</td>
                  <td className="num">{editavel ? <input className="inline curto" type="number" min={1} value={i.qtd} onChange={(e) => muda({ qtd: Number(e.target.value) })} /> : i.qtd}</td>
                  <td className="num">{editavel ? <input className="inline medio" type="number" value={i.valorUnit} onChange={(e) => muda({ valorUnit: Number(e.target.value) })} /> : brl(i.valorUnit)}</td>
                  <td className="num">{brl(i.qtd * i.valorUnit)}</td>
                  {editavel && <td className="nao-imprimir"><button className="x" onClick={() => salvar({ itens: orc.itens.filter((x) => x.id !== i.id) })}>×</button></td>}
                </tr>
              )
            })}
          </tbody>
        </table>
        {editavel && (
          <div className="linha nao-imprimir">
            <select value={adicionar} onChange={(e) => adicionarItem(e.target.value)}>
              <option value="">+ Adicionar item do catálogo…</option>
              {catalogo.map((c) => <option key={c.id} value={c.id}>{c.nome} · {brl(c.preco + c.maoDeObra)}</option>)}
            </select>
          </div>
        )}
        <div className="totais">
          <div><span>Subtotal</span><span>{brl(subtotal)}</span></div>
          <div><span>Desconto</span><span>{editavel ? <input className="inline medio" type="number" value={orc.desconto} onChange={(e) => salvar({ desconto: Number(e.target.value) })} /> : `– ${brl(orc.desconto)}`}</span></div>
          <div className="grande"><span>Total</span><strong>{brl(totalOrcamento(orc))}</strong></div>
        </div>
        {(orc.observacoes || editavel) && (
          <div className="obs">
            <h3>Observações</h3>
            {editavel ? <textarea rows={2} defaultValue={orc.observacoes} onBlur={(e) => salvar({ observacoes: e.target.value })} /> : <p>{orc.observacoes}</p>}
          </div>
        )}
        <p className="muted pequeno rodape-doc">Documento gerado pelo protótipo Oficina 3D. Valores estimados com base na inspeção visual; podem mudar após desmontagem.</p>
      </article>
    </div>
  )
}
