import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../data'
import { STATUS_ORCAMENTO, totalOrcamento, type StatusOrcamento } from '../data/types'
import { brl, dataCurta } from '../util'

export default function Orcamentos() {
  const orcamentos = useDados((r) => r.listarOrcamentos()) ?? []
  const veiculos = useDados((r) => r.listarVeiculos()) ?? []
  const clientes = useDados((r) => r.listarClientes()) ?? []
  const [filtro, setFiltro] = useState<StatusOrcamento | 'todos'>('todos')
  const lista = orcamentos.filter((o) => filtro === 'todos' || o.status === filtro)
  const vei = (id: string) => veiculos.find((v) => v.id === id)
  const soma = (s: StatusOrcamento) => orcamentos.filter((o) => o.status === s)

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div><h1>Orçamentos</h1><p className="muted">Gerados a partir das inspeções 3D</p></div>
      </header>
      <div className="kpis">
        {(['em_elaboracao', 'aguardando', 'aprovado', 'recusado'] as StatusOrcamento[]).map((s) => (
          <button key={s} className={`kpi clicavel ${filtro === s ? 'selecionado' : ''}`} onClick={() => setFiltro(filtro === s ? 'todos' : s)}>
            <span>{STATUS_ORCAMENTO[s]}</span>
            <strong>{soma(s).length}</strong>
            <small>{brl(soma(s).reduce((t, o) => t + totalOrcamento(o), 0))}</small>
          </button>
        ))}
      </div>
      <section className="cartao sem-padding">
        <table className="tabela">
          <thead><tr><th>Nº</th><th>Data</th><th>Veículo</th><th>Cliente</th><th>Itens</th><th className="num">Total</th><th>Status</th></tr></thead>
          <tbody>
            {lista.map((o) => {
              const v = vei(o.veiculoId)
              return (
                <tr key={o.id}>
                  <td><Link to={`/orcamentos/${o.id}`}>#{o.numero}</Link></td>
                  <td>{dataCurta(o.data)}</td>
                  <td>{v?.modelo} <span className="placa pequena">{v?.placa}</span></td>
                  <td>{clientes.find((c) => c.id === v?.clienteId)?.nome}</td>
                  <td>{o.itens.length}</td>
                  <td className="num"><strong>{brl(totalOrcamento(o))}</strong></td>
                  <td><span className={`tag so-${o.status}`}>{STATUS_ORCAMENTO[o.status]}</span></td>
                </tr>
              )
            })}
            {lista.length === 0 && <tr><td colSpan={7} className="muted">Nenhum orçamento.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  )
}
