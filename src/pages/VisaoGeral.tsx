import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../data'
import { STATUS_PATIO, totalOrcamento, type Orcamento } from '../data/types'
import { brl, dataHora } from '../util'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function GraficoMensal({ orcamentos }: { orcamentos: Orcamento[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const hoje = new Date()
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - 5 + i, 1)
    const valor = orcamentos
      .filter((o) => o.status === 'aprovado')
      .filter((o) => { const x = new Date(o.data); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear() })
      .reduce((s, o) => s + totalOrcamento(o), 0)
    return { rotulo: MESES[d.getMonth()], valor }
  })
  const max = Math.max(1000, ...meses.map((m) => m.valor)) * 1.1
  const W = 560, H = 200, base = 170, topo = 14, larg = 34
  const passo = (W - 40) / meses.length
  const linhas = [0, 0.5, 1].map((k) => k * max)
  return (
    <div className="grafico">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Faturamento aprovado por mês, últimos 6 meses">
        {linhas.map((v) => {
          const y = base - (v / max) * (base - topo)
          return (
            <g key={v}>
              <line x1={40} x2={W} y1={y} y2={y} stroke="var(--linha)" strokeWidth={1} />
              <text x={34} y={y + 4} textAnchor="end" className="eixo">{v >= 1000 ? `${Math.round(v / 1000)}k` : 0}</text>
            </g>
          )
        })}
        {meses.map((m, i) => {
          const h = (m.valor / max) * (base - topo)
          const x = 40 + passo * i + (passo - larg) / 2
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={40 + passo * i} y={topo} width={passo} height={base - topo} fill="transparent" />
              {h > 0 && <path d={`M${x},${base} V${base - h + 4} q0,-4 4,-4 h${larg - 8} q4,0 4,4 V${base} Z`} fill={hover === i ? '#1d5fd1' : '#2f7bf5'} />}
              <text x={x + larg / 2} y={base + 18} textAnchor="middle" className="eixo">{m.rotulo}</text>
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="grafico-tip" style={{ left: `${((40 + passo * hover + passo / 2) / W) * 100}%` }}>
          <strong>{brl(meses[hover].valor)}</strong> em {meses[hover].rotulo}
        </div>
      )}
    </div>
  )
}

export default function VisaoGeral() {
  const orcamentos = useDados((r) => r.listarOrcamentos()) ?? []
  const veiculos = useDados((r) => r.listarVeiculos()) ?? []
  const inspecoes = useDados((r) => r.listarInspecoes()) ?? []
  const clientes = useDados((r) => r.listarClientes()) ?? []
  const hoje = new Date()
  const doMes = (iso: string) => { const d = new Date(iso); return d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear() }
  const faturamento = orcamentos.filter((o) => o.status === 'aprovado' && doMes(o.data)).reduce((s, o) => s + totalOrcamento(o), 0)
  const aguardando = orcamentos.filter((o) => o.status === 'aguardando')
  const patio = veiculos.filter((v) => v.status !== 'entregue')
  const vei = (id: string) => veiculos.find((v) => v.id === id)
  const dono = (id?: string) => clientes.find((c) => c.id === id)?.nome

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Visão geral</h1>
          <p className="muted">{hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <Link to="/veiculos?novo=1" className="btn primario">+ Novo veículo</Link>
      </header>

      <div className="kpis">
        <div className="kpi"><span>Faturamento do mês</span><strong>{brl(faturamento)}</strong><small>orçamentos aprovados</small></div>
        <div className="kpi"><span>Aguardando aprovação</span><strong>{aguardando.length}</strong><small>{brl(aguardando.reduce((s, o) => s + totalOrcamento(o), 0))}</small></div>
        <div className="kpi"><span>Carros no pátio</span><strong>{patio.length}</strong><small>{patio.filter((v) => v.status === 'em_servico').length} em serviço</small></div>
        <div className="kpi"><span>Inspeções no mês</span><strong>{inspecoes.filter((i) => doMes(i.data)).length}</strong><small>{inspecoes.filter((i) => doMes(i.data)).reduce((s, i) => s + i.avarias.length, 0)} avarias registradas</small></div>
      </div>

      <div className="duas-colunas">
        <section className="cartao">
          <h2>Faturamento por mês</h2>
          <GraficoMensal orcamentos={orcamentos} />
        </section>
        <section className="cartao">
          <h2>Pátio agora</h2>
          <ul className="lista-simples">
            {patio.map((v) => (
              <li key={v.id}>
                <span className="bolinha" style={{ background: v.cor }} />
                <div className="cresce"><strong>{v.modelo}</strong> <span className="placa pequena">{v.placa}</span><div className="muted pequeno">{dono(v.clienteId)}</div></div>
                <span className={`tag st-${v.status}`}>{STATUS_PATIO[v.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="cartao">
        <h2>Últimas inspeções</h2>
        <table className="tabela">
          <thead><tr><th>Data</th><th>Veículo</th><th>Cliente</th><th>Avarias</th><th>Status</th><th /></tr></thead>
          <tbody>
            {inspecoes.slice(0, 6).map((i) => {
              const v = vei(i.veiculoId)
              return (
                <tr key={i.id}>
                  <td>{dataHora(i.data)}</td>
                  <td>{v?.modelo} <span className="placa pequena">{v?.placa}</span></td>
                  <td>{dono(v?.clienteId)}</td>
                  <td>{i.avarias.length}</td>
                  <td><span className={`tag ${i.status === 'aberta' ? 'azul' : 'cinza'}`}>{i.status === 'aberta' ? 'Aberta' : 'Concluída'}</span></td>
                  <td><Link to={`/inspecao/${i.veiculoId}?i=${i.id}`}>Abrir no 3D</Link></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
