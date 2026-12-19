import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { gravar, novoId, useDados } from '../data'
import { STATUS_PATIO, type Cliente, type StatusPatio, type Veiculo } from '../data/types'
import { MODELOS, sugerirModelo } from '../viewer/models'
import { dataCurta, km } from '../util'

const CORES = [
  ['Branco', '#f2f2f0'], ['Prata', '#d9dde2'], ['Cinza', '#6b7078'], ['Preto', '#141518'],
  ['Vermelho', '#b3121e'], ['Azul', '#1f3a68'], ['Verde', '#2f5d3a'], ['Amarelo', '#e0b220'], ['Marrom', '#5a3b2a'],
]

export default function Veiculos() {
  const veiculos = useDados((r) => r.listarVeiculos()) ?? []
  const clientesCarregados = useDados((r) => r.listarClientes())
  const clientes = clientesCarregados ?? []
  const inspecoes = useDados((r) => r.listarInspecoes()) ?? []
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<Veiculo | null>(null)
  const abrirNovo = params.get('novo') === '1'

  const dono = (id: string) => clientes.find((c) => c.id === id)
  const ultima = (id: string) => inspecoes.find((i) => i.veiculoId === id)
  const q = busca.trim().toLowerCase()
  const lista = veiculos.filter((v) => !q || `${v.placa} ${v.marca} ${v.modelo} ${dono(v.clienteId)?.nome}`.toLowerCase().includes(q))

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Veículos</h1>
          <p className="muted">{veiculos.length} veículos cadastrados</p>
        </div>
        <div className="acoes">
          <input className="busca" placeholder="Buscar placa, modelo ou cliente" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button className="btn primario" onClick={() => setParams({ novo: '1' })}>+ Novo veículo</button>
        </div>
      </header>

      <div className="cards-veiculos">
        {lista.map((v) => {
          const u = ultima(v.id)
          return (
            <article key={v.id} className="card-veiculo">
              <div className="card-faixa" style={{ background: v.cor }} />
              <div className="card-corpo">
                <div className="linha entre">
                  <span className="placa">{v.placa}</span>
                  <span className={`tag st-${v.status}`}>{STATUS_PATIO[v.status]}</span>
                </div>
                <h3>{v.marca} {v.modelo}</h3>
                <dl>
                  <div><dt>Ano</dt><dd>{v.ano}</dd></div>
                  <div><dt>Cor</dt><dd>{v.corNome}</dd></div>
                  <div><dt>Km</dt><dd>{km(v.km)}</dd></div>
                  <div><dt>Dono</dt><dd>{dono(v.clienteId)?.nome ?? '—'}</dd></div>
                  <div><dt>Última inspeção</dt><dd>{u ? `${dataCurta(u.data)} · ${u.avarias.length} avaria(s)` : 'nunca'}</dd></div>
                </dl>
                <div className="linha">
                  <Link to={`/inspecao/${v.id}`} className="btn primario cresce">Inspeção 3D</Link>
                  <button className="btn" onClick={() => setEditando(v)}>Editar</button>
                </div>
              </div>
            </article>
          )
        })}
        {lista.length === 0 && <p className="muted">Nenhum veículo encontrado.</p>}
      </div>

      {(abrirNovo || editando) && clientesCarregados && (
        <FormVeiculo
          veiculo={editando}
          clientes={clientes}
          onFechar={() => { setEditando(null); params.delete('novo'); setParams(params) }}
        />
      )}
    </div>
  )
}

function FormVeiculo({ veiculo, clientes, onFechar }: { veiculo: Veiculo | null; clientes: Cliente[]; onFechar: () => void }) {
  const [v, setV] = useState<Veiculo>(
    veiculo ?? {
      id: novoId('vei'), clienteId: clientes[0]?.id ?? '', placa: '', marca: '', modelo: '', ano: new Date().getFullYear(),
      cor: CORES[0][1], corNome: CORES[0][0], km: 0, modeloBase: 'generico-hatch', status: 'aguardando', criadoEm: new Date().toISOString(),
    },
  )
  const [novoCliente, setNovoCliente] = useState(clientes.length === 0)
  const [cliente, setCliente] = useState({ nome: '', telefone: '', email: '' })
  const [erro, setErro] = useState('')
  const set = (p: Partial<Veiculo>) => setV({ ...v, ...p })

  async function salvar() {
    if (!v.placa.trim() || !v.modelo.trim()) return setErro('Informe ao menos a placa e o modelo.')
    if (novoCliente && !cliente.nome.trim()) return setErro('Informe o nome do cliente.')
    await gravar(async (r) => {
      let clienteId = v.clienteId
      if (novoCliente) {
        const c = await r.salvarCliente({ id: novoId('cli'), ...cliente, criadoEm: new Date().toISOString() })
        clienteId = c.id
      }
      await r.salvarVeiculo({ ...v, clienteId, placa: v.placa.toUpperCase().replace(/[^A-Z0-9]/g, '') })
    })
    onFechar()
  }

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal">
        <div className="painel-topo"><h2>{veiculo ? 'Editar veículo' : 'Novo veículo'}</h2><button className="x" onClick={onFechar}>×</button></div>
        <div className="grade-form">
          <div className="campo col2">
            <span>Cliente</span>
            {novoCliente ? (
              <div className="grade-form">
                <input placeholder="Nome" value={cliente.nome} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} />
                <input placeholder="Telefone / WhatsApp" value={cliente.telefone} onChange={(e) => setCliente({ ...cliente, telefone: e.target.value })} />
              </div>
            ) : (
              <select value={v.clienteId} onChange={(e) => set({ clienteId: e.target.value })}>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome} · {c.telefone}</option>)}
              </select>
            )}
            <button className="link" onClick={() => setNovoCliente(!novoCliente)}>{novoCliente ? 'Escolher cliente existente' : '+ Cadastrar novo cliente'}</button>
          </div>
          <label className="campo"><span>Placa</span><input value={v.placa} placeholder="ABC1D23" onChange={(e) => set({ placa: e.target.value.toUpperCase() })} /></label>
          <label className="campo"><span>Marca</span><input value={v.marca} onChange={(e) => set({ marca: e.target.value, modeloBase: sugerirModelo(e.target.value, v.modelo) ?? v.modeloBase })} /></label>
          <label className="campo"><span>Modelo</span><input value={v.modelo} onChange={(e) => set({ modelo: e.target.value, modeloBase: sugerirModelo(v.marca, e.target.value) ?? v.modeloBase })} /></label>
          <label className="campo"><span>Ano</span><input type="number" value={v.ano} onChange={(e) => set({ ano: Number(e.target.value) })} /></label>
          <label className="campo"><span>Km</span><input type="number" value={v.km} onChange={(e) => set({ km: Number(e.target.value) })} /></label>
          <label className="campo">
            <span>Status no pátio</span>
            <select value={v.status} onChange={(e) => set({ status: e.target.value as StatusPatio })}>
              {Object.entries(STATUS_PATIO).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
            </select>
          </label>
          <label className="campo col2">
            <span>Modelo 3D (carroceria)</span>
            <select value={v.modeloBase} onChange={(e) => set({ modeloBase: e.target.value })}>
              {['Volkswagen', 'Renault', 'Ford'].map((marca) => (
                <optgroup key={marca} label={marca}>
                  {MODELOS.filter((m) => m.marca === marca).map((m) => <option key={m.id} value={m.id}>{m.nome} ({m.carroceria})</option>)}
                </optgroup>
              ))}
              <optgroup label="Outras marcas (genérico por carroceria)">
                {MODELOS.filter((m) => !m.marca).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </optgroup>
            </select>
            <small className="muted">Escolhido sozinho quando a marca e o modelo batem com um carro da lista.</small>
          </label>
          <div className="campo col2">
            <span>Cor (aplicada no modelo 3D)</span>
            <div className="cores">
              {CORES.map(([nome, hex]) => (
                <button key={hex} title={nome} className={v.cor === hex ? 'ativo' : ''} style={{ background: hex }} onClick={() => set({ cor: hex, corNome: nome })} />
              ))}
              <input type="color" value={v.cor} onChange={(e) => set({ cor: e.target.value, corNome: 'Personalizada' })} title="Outra cor" />
            </div>
          </div>
        </div>
        {erro && <div className="alerta">{erro}</div>}
        <div className="linha fim">
          <button className="btn" onClick={onFechar}>Cancelar</button>
          <button className="btn primario" onClick={salvar}>Salvar</button>
        </div>
      </div>
    </div>
  )
}
