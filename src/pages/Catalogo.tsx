import { useState } from 'react'
import { gravar, novoId, useDados } from '../data'
import { CATEGORIAS, type Categoria, type ItemCatalogo } from '../data/types'
import { GRUPOS, PECAS, nomePeca } from '../parts/taxonomy'
import { brl } from '../util'

export default function Catalogo() {
  const itens = useDados((r) => r.listarCatalogo()) ?? []
  const [cat, setCat] = useState<Categoria | 'todas'>('todas')
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<ItemCatalogo | null>(null)
  const q = busca.trim().toLowerCase()
  const lista = itens
    .filter((i) => cat === 'todas' || i.categoria === cat)
    .filter((i) => !q || i.nome.toLowerCase().includes(q) || i.pecas.some((p) => nomePeca(p).toLowerCase().includes(q)))
    .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome))

  const novo = (): ItemCatalogo => ({ id: novoId('srv'), tipo: 'servico', nome: '', categoria: 'Funilaria', preco: 0, maoDeObra: 0, tempoHoras: 1, pecas: [], ativo: true })

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Serviços e peças</h1>
          <p className="muted">Catálogo da oficina. Cada item fica ligado às peças do 3D onde se aplica.</p>
        </div>
        <div className="acoes">
          <input className="busca" placeholder="Buscar serviço ou peça" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button className="btn primario" onClick={() => setEditando(novo())}>+ Novo item</button>
        </div>
      </header>
      <div className="abas">
        {(['todas', ...CATEGORIAS] as const).map((c) => (
          <button key={c} className={cat === c ? 'ativo' : ''} onClick={() => setCat(c)}>
            {c === 'todas' ? 'Todas' : c} <small>{c === 'todas' ? itens.length : itens.filter((i) => i.categoria === c).length}</small>
          </button>
        ))}
      </div>
      <section className="cartao sem-padding">
        <table className="tabela">
          <thead><tr><th>Item</th><th>Categoria</th><th>Aplica-se a</th><th className="num">Peça/material</th><th className="num">Mão de obra</th><th className="num">Tempo</th><th className="num">Total</th></tr></thead>
          <tbody>
            {lista.map((i) => (
              <tr key={i.id} className="clicavel" onClick={() => setEditando(i)}>
                <td><strong>{i.nome}</strong> {i.tipo === 'peca' && <span className="tag cinza">peça</span>}</td>
                <td>{i.categoria}</td>
                <td className="pecas-cel">{i.pecas.length === 0 ? <span className="muted">Qualquer peça</span> : i.pecas.slice(0, 3).map(nomePeca).join(', ') + (i.pecas.length > 3 ? ` +${i.pecas.length - 3}` : '')}</td>
                <td className="num">{i.preco ? brl(i.preco) : '—'}</td>
                <td className="num">{i.maoDeObra ? brl(i.maoDeObra) : '—'}</td>
                <td className="num">{i.tempoHoras ? `${i.tempoHoras} h` : '—'}</td>
                <td className="num"><strong>{brl(i.preco + i.maoDeObra)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {editando && <FormItem item={editando} onFechar={() => setEditando(null)} existe={itens.some((i) => i.id === editando.id)} />}
    </div>
  )
}

function FormItem({ item, onFechar, existe }: { item: ItemCatalogo; onFechar: () => void; existe: boolean }) {
  const [it, setIt] = useState(item)
  const set = (p: Partial<ItemCatalogo>) => setIt({ ...it, ...p })
  const alterna = (id: string) => set({ pecas: it.pecas.includes(id) ? it.pecas.filter((x) => x !== id) : [...it.pecas, id] })
  async function salvar() {
    if (!it.nome.trim()) return
    await gravar((r) => r.salvarItemCatalogo(it))
    onFechar()
  }
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal largo">
        <div className="painel-topo"><h2>{existe ? 'Editar item' : 'Novo item'}</h2><button className="x" onClick={onFechar}>×</button></div>
        <div className="grade-form">
          <label className="campo col2"><span>Nome</span><input value={it.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Ex.: Reparo de para-choque" /></label>
          <label className="campo"><span>Tipo</span>
            <select value={it.tipo} onChange={(e) => set({ tipo: e.target.value as ItemCatalogo['tipo'] })}><option value="servico">Serviço</option><option value="peca">Peça</option></select>
          </label>
          <label className="campo"><span>Categoria</span>
            <select value={it.categoria} onChange={(e) => set({ categoria: e.target.value as Categoria })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="campo"><span>{it.tipo === 'peca' ? 'Preço da peça' : 'Material'} (R$)</span><input type="number" value={it.preco} onChange={(e) => set({ preco: Number(e.target.value) })} /></label>
          <label className="campo"><span>Mão de obra (R$)</span><input type="number" value={it.maoDeObra} onChange={(e) => set({ maoDeObra: Number(e.target.value) })} /></label>
          <label className="campo"><span>Tempo (horas)</span><input type="number" step="0.5" value={it.tempoHoras} onChange={(e) => set({ tempoHoras: Number(e.target.value) })} /></label>
          <label className="campo"><span>Código (opcional)</span><input value={it.codigo ?? ''} onChange={(e) => set({ codigo: e.target.value })} /></label>
          <div className="campo col2">
            <span>Aplica-se às peças ({it.pecas.length === 0 ? 'nenhuma marcada = qualquer peça' : `${it.pecas.length} marcadas`})</span>
            <div className="pecas-grade">
              {GRUPOS.map((g) => (
                <fieldset key={g}>
                  <legend>{g}</legend>
                  {PECAS.filter((p) => p.grupo === g).map((p) => (
                    <label key={p.id}><input type="checkbox" checked={it.pecas.includes(p.id)} onChange={() => alterna(p.id)} /> {p.nome}</label>
                  ))}
                </fieldset>
              ))}
            </div>
          </div>
        </div>
        <div className="linha fim">
          {existe && <button className="btn perigo" onClick={async () => { await gravar((r) => r.excluirItemCatalogo(it.id)); onFechar() }}>Excluir</button>}
          <span className="espaco" />
          <button className="btn" onClick={onFechar}>Cancelar</button>
          <button className="btn primario" onClick={salvar}>Salvar</button>
        </div>
      </div>
    </div>
  )
}
