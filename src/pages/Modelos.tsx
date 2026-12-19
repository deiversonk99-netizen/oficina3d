import { useState } from 'react'
import Viewer3D from '../components/Viewer3D'
import { MODELOS, modeloPorId } from '../viewer/models'

const CORES = ['#b3121e', '#d9dde2', '#1f3a68', '#141518', '#f2f2f0', '#6b7078', '#2f5d3a']

export default function Modelos() {
  const [id, setId] = useState(MODELOS[0].id)
  const [cor, setCor] = useState(CORES[0])
  const [giro, setGiro] = useState(true)
  const m = modeloPorId(id)
  const g = m.gerador
  const marcas = [...new Set(MODELOS.map((x) => x.marca ?? 'Outros'))]
  return (
    <div className="pagina mapeador">
      <header className="pagina-topo">
        <div>
          <h1>Modelos 3D</h1>
          <p className="muted">Os carros disponíveis para a inspeção. Gire, aproxime e passe o mouse para ver as peças.</p>
        </div>
      </header>
      <div className="inspecao-grade">
        <section className="palco">
          <Viewer3D modeloId={id} cor={cor} autoGiro={giro} />
          <div className="palco-barra">
            {CORES.map((c) => <button key={c} className={`chip cor ${cor === c ? 'ativo' : ''}`} style={{ background: c }} onClick={() => setCor(c)} aria-label="Cor" />)}
            <button className={`chip ${giro ? 'ativo' : ''}`} onClick={() => setGiro(!giro)}>⟳ Girar</button>
          </div>
        </section>
        <aside className="painel">
          {marcas.map((marca) => (
            <div key={marca}>
              <h2 className="pequeno-titulo">{marca}</h2>
              <ul className="lista-objetos">
                {MODELOS.filter((x) => (x.marca ?? 'Outros') === marca).map((x) => (
                  <li key={x.id} className={x.id === id ? 'sel' : ''} onClick={() => setId(x.id)} data-modelo={x.id}>
                    <span>{x.nome}</span>
                    <small>{x.carroceria}{x.gerador ? ` · ${x.gerador.comprimento.toFixed(2)} m` : ' · arquivo GLB'}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {g && (
            <p className="muted pequeno">
              Medidas aproximadas: {g.comprimento} m × {g.largura} m × {g.altura} m, entre-eixos {g.entreEixos} m.
              Forma genérica gerada pelo sistema, sem logotipo e sem copiar o desenho da montadora.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
