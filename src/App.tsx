import { NavLink, Outlet, Route, Routes } from 'react-router-dom'
import VisaoGeral from './pages/VisaoGeral'
import Veiculos from './pages/Veiculos'
import Inspecao from './pages/Inspecao'
import Catalogo from './pages/Catalogo'
import Orcamentos from './pages/Orcamentos'
import OrcamentoDetalhe from './pages/OrcamentoDetalhe'
import Aprovacao from './pages/Aprovacao'
import Mapeador from './pages/Mapeador'
import Configuracoes from './pages/Configuracoes'
import Modelos from './pages/Modelos'

const MENU = [
  { to: '/', rotulo: 'Visão geral', icone: '▦' },
  { to: '/veiculos', rotulo: 'Veículos', icone: '🚗' },
  { to: '/catalogo', rotulo: 'Serviços e peças', icone: '🔧' },
  { to: '/orcamentos', rotulo: 'Orçamentos', icone: '🧾' },
  { to: '/modelos', rotulo: 'Modelos 3D', icone: '🚙' },
  { to: '/mapeador', rotulo: 'Mapeador de peças', icone: '🧩' },
  { to: '/configuracoes', rotulo: 'Configurações', icone: '⚙' },
]

function Layout() {
  return (
    <div className="app">
      <nav className="lateral">
        <div className="marca">
          <span className="logo">O3D</span>
          <div>
            <strong>Oficina 3D</strong>
            <small>protótipo local</small>
          </div>
        </div>
        {MENU.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.to === '/'} className={({ isActive }) => (isActive ? 'ativo' : '')}>
            <span className="icone">{m.icone}</span>
            {m.rotulo}
          </NavLink>
        ))}
        <div className="rodape-lateral">Dados salvos só neste navegador</div>
      </nav>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/aprovacao/:id" element={<Aprovacao />} />
      <Route element={<Layout />}>
        <Route index element={<VisaoGeral />} />
        <Route path="veiculos" element={<Veiculos />} />
        <Route path="inspecao/:veiculoId" element={<Inspecao />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="orcamentos" element={<Orcamentos />} />
        <Route path="orcamentos/:id" element={<OrcamentoDetalhe />} />
        <Route path="mapeador" element={<Mapeador />} />
        <Route path="modelos" element={<Modelos />} />
        <Route path="configuracoes" element={<Configuracoes />} />
        <Route path="*" element={<div className="pagina"><h1>Página não encontrada</h1></div>} />
      </Route>
    </Routes>
  )
}
