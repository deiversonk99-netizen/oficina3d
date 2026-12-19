import { useState } from 'react'
import { gravar } from '../data'
import { MODELOS } from '../viewer/models'

export default function Configuracoes() {
  const [feito, setFeito] = useState(false)
  let usado = 0
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!
    if (k.startsWith('oficina3d:')) usado += (localStorage.getItem(k) ?? '').length
  }
  return (
    <div className="pagina">
      <header className="pagina-topo"><div><h1>Configurações</h1><p className="muted">Protótipo local: os dados ficam só neste navegador.</p></div></header>
      <section className="cartao">
        <h2>Dados</h2>
        <p>Espaço usado no navegador: <strong>{(usado / 1024).toFixed(0)} KB</strong> de cerca de 5.000 KB. Fotos ocupam a maior parte.</p>
        <button
          className="btn perigo"
          onClick={async () => {
            if (!confirm('Apagar tudo o que foi cadastrado e voltar aos dados de exemplo?')) return
            await gravar((r) => r.restaurarDadosExemplo())
            setFeito(true)
          }}
        >Restaurar dados de exemplo</button>
        {feito && <span className="muted"> Pronto, dados de exemplo restaurados.</span>}
      </section>
      <section className="cartao">
        <h2>Modelos 3D e licenças</h2>
        <ul className="lista-simples">
          {MODELOS.map((m) => (
            <li key={m.id}>
              <div className="cresce"><strong>{m.nome}</strong><div className="muted pequeno">{m.credito}</div></div>
              <a href={m.licencaUrl} target="_blank" rel="noreferrer">{m.licenca}</a>
              <a href={m.fonteUrl} target="_blank" rel="noreferrer">fonte</a>
            </li>
          ))}
        </ul>
      </section>
      <section className="cartao">
        <h2>Próximo passo: Supabase</h2>
        <p className="muted">Todas as telas usam a interface <code>Repository</code> (src/data/repository.ts). Para ligar o Supabase, crie uma <code>SupabaseRepository</code> com os mesmos métodos e troque a linha em <code>src/data/index.ts</code>. As fotos e vistas passam a ir para o Supabase Storage em vez do navegador.</p>
      </section>
    </div>
  )
}
