import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Gerador de carros 3D no navegador, já dividido em peças com o ID da taxonomia.
 *
 * A carroceria é uma superfície "lofted": uma seção transversal por estação ao longo do
 * comprimento. A seção tem faixas fixas (assoalho, saia, lateral, vidros, teto) e as estações
 * caem exatamente nas linhas de porta, para-brisa e caixas de roda. Assim cada peça é um
 * retângulo limpo da grade, sem serrilhado.
 *
 * Não copia o desenho de nenhuma montadora: cada carro é uma forma genérica com as proporções
 * aproximadas do modelo (medidas, altura do capô, inclinação do para-brisa, traseira), sem logotipo.
 */
export type Carroceria = 'hatch' | 'sedan' | 'suv' | 'picape_simples' | 'picape_dupla'

export type Estilo = {
  capo: number // comprimento do capô (fração do comprimento)
  parabrisa: number // projeção do para-brisa em z
  vidroTras: number // projeção do vidro traseiro em z
  tampa: number // comprimento do porta-malas (sedã) ou da caçamba (picape)
  alturaCapo: number // altura na base do para-brisa (fração da altura)
  alturaBico: number // altura da frente do capô
  alturaTraseira: number // altura da borda traseira inferior da tampa
  alturaTampa: number // topo da tampa traseira (hatch/SUV), do porta-malas (sedã) ou da caçamba
  tetoTras: number // altura do teto no fim do vidro traseiro
  cinturaF: number
  cinturaT: number
  parachoque: number // altura da linha do para-choque
  recolhimento: number // inclinação dos vidros laterais
  arredFrente: number // arredondamento da frente vista de cima
  arredTras: number
  faixaFarol: [number, number] // fração da faixa lateral ocupada pelos faróis (de baixo para cima)
  larguraGrade: number // fração da largura da frente
  moldura: boolean // molduras pretas de SUV
  rack: boolean // barras no teto
  portaFrente: number // comprimento da porta dianteira (fração)
  portaTras: number // 0 = sem porta traseira
}

export type ParamsCarro = {
  carroceria: Carroceria
  comprimento: number
  largura: number
  altura: number
  entreEixos: number
  raioRoda?: number
  vaoLivre?: number
  estilo?: Partial<Estilo>
}

const BASE: Record<Carroceria, Estilo> = {
  hatch: {
    capo: 0.25, parabrisa: 0.165, vidroTras: 0.115, tampa: 0, alturaCapo: 0.63, alturaBico: 0.56, alturaTraseira: 0.5,
    alturaTampa: 0.69, tetoTras: 0.94, cinturaF: 0.6, cinturaT: 0.63, parachoque: 0.37, recolhimento: 0.27,
    arredFrente: 0.13, arredTras: 0.1, faixaFarol: [0.35, 1], larguraGrade: 0.42, moldura: false, rack: false,
    portaFrente: 0.255, portaTras: 0.2,
  },
  sedan: {
    capo: 0.245, parabrisa: 0.16, vidroTras: 0.15, tampa: 0.17, alturaCapo: 0.63, alturaBico: 0.56, alturaTraseira: 0.52,
    alturaTampa: 0.67, tetoTras: 0.96, cinturaF: 0.6, cinturaT: 0.64, parachoque: 0.37, recolhimento: 0.27,
    arredFrente: 0.12, arredTras: 0.11, faixaFarol: [0.35, 1], larguraGrade: 0.42, moldura: false, rack: false,
    portaFrente: 0.235, portaTras: 0.19,
  },
  suv: {
    capo: 0.25, parabrisa: 0.15, vidroTras: 0.065, tampa: 0, alturaCapo: 0.7, alturaBico: 0.65, alturaTraseira: 0.5,
    alturaTampa: 0.66, tetoTras: 0.96, cinturaF: 0.61, cinturaT: 0.64, parachoque: 0.38, recolhimento: 0.24,
    arredFrente: 0.11, arredTras: 0.08, faixaFarol: [0.32, 1], larguraGrade: 0.44, moldura: true, rack: true,
    portaFrente: 0.25, portaTras: 0.2,
  },
  picape_simples: {
    capo: 0.25, parabrisa: 0.15, vidroTras: 0.012, tampa: 0.4, alturaCapo: 0.67, alturaBico: 0.6, alturaTraseira: 0.52,
    alturaTampa: 0.62, tetoTras: 0.97, cinturaF: 0.62, cinturaT: 0.63, parachoque: 0.38, recolhimento: 0.22,
    arredFrente: 0.11, arredTras: 0.05, faixaFarol: [0.35, 1], larguraGrade: 0.42, moldura: false, rack: false,
    portaFrente: 0.25, portaTras: 0,
  },
  picape_dupla: {
    capo: 0.24, parabrisa: 0.14, vidroTras: 0.012, tampa: 0.31, alturaCapo: 0.7, alturaBico: 0.65, alturaTraseira: 0.52,
    alturaTampa: 0.62, tetoTras: 0.97, cinturaF: 0.63, cinturaT: 0.64, parachoque: 0.39, recolhimento: 0.2,
    arredFrente: 0.1, arredTras: 0.04, faixaFarol: [0.32, 1], larguraGrade: 0.46, moldura: true, rack: false,
    portaFrente: 0.2, portaTras: 0.16,
  },
}

/** Interpolação cúbica monotônica (curvas suaves sem ultrapassar os pontos). */
function pchip(xs: number[], ys: number[]) {
  const n = xs.length
  const h: number[] = [], d: number[] = [], m: number[] = new Array(n).fill(0)
  for (let i = 0; i < n - 1; i++) {
    h.push(Math.max(1e-6, xs[i + 1] - xs[i]))
    d.push((ys[i + 1] - ys[i]) / h[i])
  }
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0
    else {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    }
  }
  return (x: number) => {
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const t = Math.min(1, Math.max(0, (x - xs[i]) / h[i]))
    const t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]
  }
}

export const MATERIAIS = () => ({
  Pintura: new THREE.MeshPhysicalMaterial({ name: 'Pintura', color: '#b3121e', metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }),
  Vidro: new THREE.MeshPhysicalMaterial({ name: 'Vidro', color: '#0b1118', metalness: 0.2, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide }),
  Plastico: new THREE.MeshStandardMaterial({ name: 'Plastico', color: '#18191c', roughness: 0.7, side: THREE.DoubleSide }),
  Grade: new THREE.MeshStandardMaterial({ name: 'Grade', color: '#0d0e10', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }),
  Farol: new THREE.MeshPhysicalMaterial({ name: 'Farol', color: '#dfe6ee', metalness: 0.9, roughness: 0.06, clearcoat: 1, emissive: '#7d8896', emissiveIntensity: 0.35, side: THREE.DoubleSide }),
  Lanterna: new THREE.MeshPhysicalMaterial({ name: 'Lanterna', color: '#7a0710', metalness: 0.3, roughness: 0.05, clearcoat: 1, emissive: '#c0101c', emissiveIntensity: 0.6, side: THREE.DoubleSide }),
  Capota: new THREE.MeshStandardMaterial({ name: 'Capota', color: '#222428', roughness: 0.9, side: THREE.DoubleSide }),
  Pneu: new THREE.MeshStandardMaterial({ name: 'Pneu', color: '#161616', roughness: 0.95 }),
  Roda: new THREE.MeshStandardMaterial({ name: 'Roda', color: '#cfd3d8', metalness: 0.92, roughness: 0.22 }),
  Freio: new THREE.MeshStandardMaterial({ name: 'Freio', color: '#6d7075', metalness: 0.8, roughness: 0.45 }),
  Placa: new THREE.MeshStandardMaterial({ name: 'Placa', color: '#f4f6f8', roughness: 0.5 }),
  Fundo: new THREE.MeshStandardMaterial({ name: 'Fundo', color: '#0e0f11', roughness: 0.95, side: THREE.DoubleSide }),
})
type Mats = ReturnType<typeof MATERIAIS>

// Faixas da seção (segmentos por meia seção, de baixo para cima)
const NF = 2, NE = 1, NS1 = 6, NS2 = 9, NG = 6, NR = 10
const K = NF + NE + NS1 + NS2 + NG + NR
type Faixa = 'fundo' | 'saia' | 'lateral' | 'vidro' | 'teto'
function faixaDe(j: number): [Faixa, number, number] {
  if (j < NF + NE) return ['fundo', j, NF + NE]
  if (j < NF + NE + NS1) return ['saia', j - NF - NE, NS1]
  if (j < NF + NE + NS1 + NS2) return ['lateral', j - NF - NE - NS1, NS2]
  if (j < NF + NE + NS1 + NS2 + NG) return ['vidro', j - NF - NE - NS1 - NS2, NG]
  return ['teto', j - NF - NE - NS1 - NS2 - NG, NR]
}

export function gerarCarro(params: ParamsCarro): THREE.Group {
  const L = params.comprimento, W = params.largura, H = params.altura
  const tipo = params.carroceria
  const e: Estilo = { ...BASE[tipo], ...params.estilo }
  const picape = tipo.startsWith('picape')
  const grande = tipo !== 'hatch' && tipo !== 'sedan'
  const r = params.raioRoda ?? (grande ? 0.34 : 0.3)
  const c = params.vaoLivre ?? (grande ? 0.2 : 0.15)
  const balanco = L - params.entreEixos
  const zTras = (balanco * 0.44) / L
  const zFrente = 1 - (balanco * 0.56) / L
  const larguraPneu = grande ? 0.235 : 0.195
  const R = r * 1.13 // raio da caixa de roda
  const Rn = R / L
  const mats = MATERIAIS()
  const zAbs = (zn: number) => (zn - 0.5) * L

  // ---- perfil lateral (linha de cima) a partir do estilo
  const zPara = 1 - e.capo // base do para-brisa
  const zTetoF = zPara - e.parabrisa
  type Ponto = [number, number, string]
  let topo: Ponto[]
  let zTetoT: number
  let zVidroT: number
  if (tipo === 'sedan') {
    const zt = e.tampa
    zTetoT = zt + e.vidroTras
    topo = [[0, e.alturaTraseira, ''], [0.02, e.alturaTampa - 0.01, 'tampa_traseira'], [zt, e.alturaTampa + 0.02, 'tampa_traseira'], [zTetoT, e.tetoTras, 'vidro_traseiro'], [zTetoT + 0.04, 1, 'teto'], [zTetoF, 1, 'teto'], [zPara, e.alturaCapo, 'para_brisa'], [0.975, e.alturaBico, 'capo'], [1, e.alturaBico - 0.06, 'capo']]
    zVidroT = zTetoT + 0.045
  } else if (picape) {
    const zc = e.tampa
    zTetoT = zc + 0.03
    topo = [[0, e.alturaTraseira, ''], [0.012, e.alturaTampa, 'tampa_cacamba'], [zc - 0.006, e.alturaTampa, 'cacamba'], [zc + 0.004, e.alturaTampa + 0.05, 'vidro_traseiro'], [zc + 0.012, e.tetoTras, 'vidro_traseiro'], [zc + 0.03, 1, 'teto'], [zTetoF, 1, 'teto'], [zPara, e.alturaCapo, 'para_brisa'], [0.975, e.alturaBico, 'capo'], [1, e.alturaBico - 0.06, 'capo']]
    zVidroT = zc + 0.035
  } else {
    const zv = 0.025 + e.vidroTras
    zTetoT = zv + 0.035
    topo = [[0, e.alturaTraseira, ''], [0.025, e.alturaTampa, 'tampa_traseira'], [zv, e.tetoTras, 'vidro_traseiro'], [zTetoT, 1, 'teto'], [zTetoF, 1, 'teto'], [zPara, e.alturaCapo, 'para_brisa'], [0.975, e.alturaBico, 'capo'], [1, e.alturaBico - 0.06, 'capo']]
    zVidroT = zTetoT + 0.01
  }
  const curvaTopo = pchip(topo.map((p) => p[0]), topo.map((p) => p[1]))
  const parteTopo = (z: number) => {
    for (let i = 1; i < topo.length; i++) if (z <= topo[i][0]) return topo[i][2]
    return topo[topo.length - 1][2]
  }

  // portas e vidros
  const pF1 = zPara - 0.006
  const pF0 = pF1 - e.portaFrente
  const pT0 = e.portaTras > 0 ? pF0 - e.portaTras : pF0
  const vidroF = zPara - 0.03

  // ---- estações em z (densas nas quinas e exatamente nas linhas de peça)
  const est = new Set<number>()
  for (let i = 0; i <= 110; i++) est.add(i / 110)
  for (const z of [pF0, pF1, pT0, zPara, zTetoF, zTetoT, zVidroT, vidroF, 0.045, 0.955, 0.975, 0.025, 0.012, 0.02]) est.add(z)
  for (const [z] of topo) est.add(z)
  for (const zw of [zTras, zFrente]) {
    for (let k = -16; k <= 16; k++) est.add(zw + Rn * Math.sin((k / 16) * (Math.PI / 2)))
    est.add(zw - Rn * 1.0005)
    est.add(zw + Rn * 1.0005)
    est.add(zw - Rn - 0.012)
    est.add(zw + Rn + 0.012)
  }
  const zs = [...est].filter((z) => z >= 0 && z <= 1).sort((a, b) => a - b).filter((z, i, a) => i === 0 || z - a[i - 1] > 1e-4)

  const planta = (zn: number) => {
    const zf = 0.15
    let k = 1
    if (zn > 1 - zf) k -= e.arredFrente * Math.pow((zn - (1 - zf)) / zf, 2.2)
    if (zn < zf) k -= e.arredTras * Math.pow((zf - zn) / zf, 2.2)
    return k
  }
  const yBase = (zn: number) => c + 0.09 * Math.pow(Math.max(0, Math.abs(zn - 0.5) * 2 - 0.84) / 0.16, 2)
  const cintura = (zn: number) => (e.cinturaT + (e.cinturaF - e.cinturaT) * zn) * H

  // ---- seção transversal: K+1 pontos de baixo (centro) até o topo (centro), lado positivo
  function secao(zn: number): [number, number][] {
    const top = curvaTopo(zn) * H
    const bot = yBase(zn)
    const meia = (W / 2) * planta(zn)
    const za = zAbs(zn)
    let yb = bot
    for (const zw of [zTras, zFrente]) {
      const dz = za - zAbs(zw)
      if (Math.abs(dz) < R) yb = Math.max(yb, r + Math.sqrt(R * R - dz * dz))
    }
    const D = larguraPneu * 1.3
    const yBelt = Math.min(cintura(zn), top - 0.075)
    const yBump = Math.min(Math.max(yb + 0.012, e.parachoque * H), yBelt - 0.02)
    const s1base = Math.min(yb, yBump - 0.01)
    const pts: [number, number][] = []
    pts.push([0, bot], [meia - D, bot], [meia - D, Math.max(bot, s1base)])
    for (let i = 0; i < NS1; i++) {
      const t = i / NS1
      const tuck = 1 - 0.045 * Math.pow(1 - t, 2)
      pts.push([meia * tuck - (i === 0 ? 0.02 : 0), s1base + (yBump - s1base) * t])
    }
    const yVinco = yBump + 0.72 * (yBelt - yBump)
    for (let i = 0; i < NS2; i++) {
      const t = i / NS2
      const y = yBump + (yBelt - yBump) * t
      const bojo = 0.006 * Math.sin(Math.PI * t) + 0.01 * Math.exp(-Math.pow((y - yVinco) / 0.035, 2))
      pts.push([meia * (1 + bojo), y])
    }
    const altG = top - yBelt
    const k = Math.min(1, Math.max(0, altG / (0.3 * H)))
    const raioTeto = Math.min(0.1, altG * 0.33)
    const yTopoG = top - raioTeto
    const xT = meia * (1 - e.recolhimento * k) - (1 - k) * 0.01
    const xBelt = meia * (1 - 0.012 * k)
    for (let i = 0; i < NG; i++) {
      const t = i / NG
      pts.push([xBelt + (xT - xBelt) * t, yBelt + (yTopoG - yBelt) * t])
    }
    const nE = 2.4
    for (let i = 0; i <= NR; i++) {
      const th = (Math.PI / 2) * (i / NR)
      const x = xT * Math.pow(Math.cos(th), 2 / nE)
      const y = yTopoG + (top - yTopoG) * Math.pow(Math.sin(th), 2 / nE) + 0.012 * (1 - Math.pow(x / Math.max(xT, 1e-6), 2))
      pts.push([i === NR ? 0 : x, y])
    }
    return pts
  }

  // ---- vértices e quads do corpo
  const pos: number[] = []
  const anel = 2 * K
  type Quad = { v: [number, number, number, number]; z: number; j: number; lado: number; face?: 'F' | 'T'; u?: number }
  const quads: Quad[] = []
  const aneis: number[][] = []
  for (const zn of zs) {
    const pts = secao(zn)
    const base = pos.length / 3
    const z = zAbs(zn)
    for (let i = 0; i < K; i++) pos.push(-pts[i][0], pts[i][1], z)
    for (let i = K; i > 0; i--) pos.push(pts[i][0], pts[i][1], z)
    aneis.push(Array.from({ length: anel }, (_, j) => base + j))
  }
  for (let s = 0; s < zs.length - 1; s++) {
    for (let a = 0; a < anel; a++) {
      const b = (a + 1) % anel
      const direita = a < K
      const j = direita ? a : anel - 1 - a // segmento entre os pontos j e j+1 da meia seção
      quads.push({ v: [aneis[s][a], aneis[s + 1][a], aneis[s + 1][b], aneis[s][b]], z: (zs[s] + zs[s + 1]) / 2, j, lado: direita ? -1 : 1 })
    }
  }

  // ---- frente e traseira: linhas horizontais ligando o ponto j da direita ao da esquerda
  const colunas = [...new Set([-1, -0.9, -0.74, -e.larguraGrade, -0.25, 0, 0.25, e.larguraGrade, 0.74, 0.9, 1])].sort((a, b) => a - b)
  function tampa(s: number, sentido: 1 | -1) {
    const ring = aneis[s]
    const z0 = pos[ring[0] * 3 + 2]
    const linhasIdx: number[][] = []
    for (let j = 0; j <= K; j++) {
      const iDir = j < K ? ring[j] : ring[K]
      const iEsq = j === 0 ? ring[0] : ring[anel - j]
      const xr = Math.abs(pos[iDir * 3])
      const y = pos[iDir * 3 + 1]
      const linha: number[] = []
      for (const u of colunas) {
        if (u === -1) linha.push(iDir)
        else if (u === 1) linha.push(iEsq)
        else {
          linha.push(pos.length / 3)
          const bojo = 0.07 * (1 - u * u) * Math.min(1, j / (NF + NE + 2))
          pos.push(u * xr, y, z0 + sentido * bojo)
        }
      }
      linhasIdx.push(linha)
    }
    for (let j = 0; j < K; j++) {
      for (let k = 0; k < colunas.length - 1; k++) {
        const a = linhasIdx[j][k], b = linhasIdx[j][k + 1], cc = linhasIdx[j + 1][k + 1], d = linhasIdx[j + 1][k]
        const u = (colunas[k] + colunas[k + 1]) / 2
        quads.push({ v: sentido > 0 ? [a, b, cc, d] : [a, d, cc, b], z: sentido > 0 ? 1 : 0, j, lado: u < 0 ? -1 : 1, face: sentido > 0 ? 'F' : 'T', u })
      }
    }
  }
  tampa(zs.length - 1, 1)
  tampa(0, -1)

  // ---- classificação: cada quad vira uma peça pela faixa e pela posição em z
  const ehVidro = (p: string) => p.startsWith('vidro') || p === 'para_brisa'
  function classificar(q: Quad): string {
    const [fx, i, n] = faixaDe(q.j)
    const l = q.lado > 0 ? 'esq' : 'dir'
    const t = (i + 0.5) / n
    const z = q.z
    if (fx === 'fundo') return '__fundo'
    const [f0, f1] = e.faixaFarol
    if (q.face === 'F') {
      const au = Math.abs(q.u!)
      if (fx === 'saia') return au < 0.42 && t > 0.3 && t < 0.75 ? 'grade_dianteira' : 'para_choque_dianteiro'
      if (fx === 'lateral') {
        if (au < e.larguraGrade) return t > 0.4 && t < 0.92 ? 'grade_dianteira' : 'para_choque_dianteiro'
        return t >= f0 && t <= f1 ? `farol_${l}` : 'para_choque_dianteiro'
      }
      return 'capo'
    }
    if (q.face === 'T') {
      const au = Math.abs(q.u!)
      if (fx === 'saia') return 'para_choque_traseiro'
      if (fx === 'lateral') {
        if (t > 0.3 && au > 0.5) return `lanterna_${l}`
        if (t < 0.3) return 'para_choque_traseiro'
        return picape ? 'tampa_cacamba' : 'tampa_traseira'
      }
      return picape ? 'tampa_cacamba' : 'tampa_traseira'
    }
    const entreRodas = z > zTras + Rn && z < zFrente - Rn
    const frenteRoda = z >= zFrente + Rn
    const atrasRoda = z <= zTras - Rn
    const corpo = () => {
      if (z > pF1) return `para_lama_dianteiro_${l}`
      if (z > pF0) return `porta_dianteira_${l}`
      if (e.portaTras > 0 && z > pT0) return `porta_traseira_${l}`
      return `lateral_traseira_${l}`
    }
    if (fx === 'saia') {
      if (frenteRoda) return 'para_choque_dianteiro'
      if (atrasRoda) return 'para_choque_traseiro'
      if (entreRodas && t < 0.5) return `soleira_${l}`
      return corpo()
    }
    if (fx === 'lateral') {
      if (z > 0.955 && t >= f0) return `farol_${l}`
      if (z < 0.05 && t > 0.3) return `lanterna_${l}`
      if (frenteRoda && t < 0.35) return 'para_choque_dianteiro'
      if (atrasRoda && t < 0.3) return 'para_choque_traseiro'
      return corpo()
    }
    const pt = parteTopo(z)
    if (fx === 'vidro') {
      if (picape && z < e.tampa) return `lateral_traseira_${l}`
      if (z > vidroF || pt === 'capo') return z > pF1 ? `para_lama_dianteiro_${l}` : `coluna_${l}`
      if (z < zVidroT) return pt === 'tampa_traseira' ? `lateral_traseira_${l}` : `coluna_${l}`
      if (Math.abs(z - pF0) < 0.013) return `coluna_${l}`
      if (e.portaTras > 0 && Math.abs(z - pT0) < 0.008 && pT0 > zVidroT + 0.02) return `coluna_${l}`
      return z > pF0 ? `vidro_porta_${l}` : `vidro_lateral_traseiro_${l}`
    }
    if (i < 2) {
      if (pt === 'para_brisa' || pt === 'vidro_traseiro') return `coluna_${l}`
      if (pt === 'capo') return `para_lama_dianteiro_${l}`
      if (pt === 'cacamba') return `lateral_traseira_${l}`
      if (pt === 'tampa_traseira' && tipo === 'sedan') return `lateral_traseira_${l}`
    }
    if (!pt) return picape ? 'tampa_cacamba' : 'tampa_traseira'
    return pt
  }

  const partes = new Map<string, number[]>()
  const parteQ: string[] = []
  for (const q of quads) {
    const p = classificar(q)
    parteQ.push(p)
    const [a, b, cc, d] = q.v
    let l = partes.get(p)
    if (!l) partes.set(p, (l = []))
    l.push(a, b, cc, a, cc, d)
  }

  const geoBase = new THREE.BufferGeometry()
  geoBase.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const todos: number[] = []
  for (const l of partes.values()) todos.push(...l)
  geoBase.setIndex(todos)
  geoBase.computeVertexNormals()

  const grupo = new THREE.Group()
  grupo.name = 'CarroGerado'
  grupo.userData.gerado = true

  const materialDe = (p: string): THREE.Material => {
    if (ehVidro(p)) return mats.Vidro
    if (p.startsWith('farol')) return mats.Farol
    if (p.startsWith('lanterna')) return mats.Lanterna
    if (p === 'grade_dianteira') return mats.Grade
    if (p.startsWith('coluna')) return mats.Plastico
    if (p === 'cacamba') return mats.Capota
    if (p === '__fundo') return mats.Fundo
    if (e.moldura && p.startsWith('soleira')) return mats.Plastico
    return mats.Pintura
  }
  for (const [p, ids] of partes) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', geoBase.getAttribute('position'))
    g.setAttribute('normal', geoBase.getAttribute('normal'))
    g.setIndex(ids)
    g.computeBoundingSphere()
    const m = new THREE.Mesh(g, materialDe(p))
    m.name = p
    if (!p.startsWith('__')) m.userData.parte = p
    grupo.add(m)
  }

  // ---- frisos: arestas entre peças diferentes
  const arestas = new Map<string, Set<string>>()
  quads.forEach((q, qi) => {
    const [a, b, cc, d] = q.v
    for (const [x, y] of [[a, b], [b, cc], [cc, d], [d, a]]) {
      if (x === y) continue
      const k = x < y ? `${x}_${y}` : `${y}_${x}`
      let s = arestas.get(k)
      if (!s) arestas.set(k, (s = new Set()))
      s.add(parteQ[qi])
    }
  })
  const nrm = geoBase.getAttribute('normal')
  const seg: number[] = []
  for (const [k, s] of arestas) {
    if (s.size < 2 || [...s].some((p) => p.startsWith('__'))) continue
    const [a, b] = k.split('_').map(Number)
    for (const i of [a, b]) seg.push(pos[i * 3] + nrm.getX(i) * 0.002, pos[i * 3 + 1] + nrm.getY(i) * 0.002, pos[i * 3 + 2] + nrm.getZ(i) * 0.002)
  }
  const frisos = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)),
    new THREE.LineBasicMaterial({ color: '#000000', transparent: true, opacity: 0.55 }),
  )
  frisos.name = '__frisos'
  grupo.add(frisos)

  // ---- rodas
  for (const [nome, zw] of [['roda_traseira', zTras], ['roda_dianteira', zFrente]] as const) {
    for (const sx of [1, -1]) {
      const g = criarRoda(r, larguraPneu, mats, sx)
      g.name = `${nome}_${sx > 0 ? 'esq' : 'dir'}`
      g.userData.parte = g.name
      g.position.set(sx * (W / 2 - larguraPneu / 2 - 0.04), r, zAbs(zw))
      grupo.add(g)
    }
  }

  // ---- peças pequenas
  const xLateral = (zn: number, y: number) => {
    const pts = secao(zn)
    let melhor = pts[NF + NE]
    for (const p of pts.slice(NF + NE, NF + NE + NS1 + NS2 + 1)) if (Math.abs(p[1] - y) < Math.abs(melhor[1] - y)) melhor = p
    return melhor[0]
  }
  const peca = (nome: string, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.name = nome
    m.userData.parte = nome
    grupo.add(m)
    return m
  }
  const zRetro = vidroF - 0.012
  const yRetro = cintura(zRetro) + 0.05
  for (const sx of [1, -1]) {
    const l = sx > 0 ? 'esq' : 'dir'
    const xb = xLateral(zRetro, yRetro - 0.06)
    const corpoRetro = peca(`retrovisor_${l}`, new RoundedBoxGeometry(0.2, 0.11, 0.1, 3, 0.04), mats.Pintura, sx * (xb + 0.11), yRetro, zAbs(zRetro))
    corpoRetro.rotation.y = sx * 0.12
    peca(`retrovisor_${l}`, new RoundedBoxGeometry(0.08, 0.04, 0.07, 2, 0.015), mats.Plastico, sx * (xb + 0.03), yRetro - 0.03, zAbs(zRetro) + 0.01)
    const yMac = cintura(pF0) - 0.08
    for (const zm of [pF0 + 0.035, ...(e.portaTras > 0 ? [pT0 + 0.035] : [])]) {
      peca(`macaneta_${l}`, new RoundedBoxGeometry(0.025, 0.03, 0.14, 2, 0.01), e.moldura ? mats.Plastico : mats.Pintura, sx * (xLateral(zm, yMac) + 0.01), yMac, zAbs(zm))
    }
  }
  const placaGeo = () => new RoundedBoxGeometry(0.4, 0.13, 0.012, 2, 0.006)
  peca('placa', placaGeo(), mats.Placa, 0, e.parachoque * 0.62 * H, L / 2 + 0.075)
  const yPlacaT = picape || tipo === 'sedan' ? e.parachoque * 0.78 * H : (e.parachoque + 0.08) * H
  peca('placa', placaGeo(), mats.Placa, 0, yPlacaT, -L / 2 - 0.075)

  const yLimp = curvaTopo(zPara + 0.004) * H + 0.02
  for (const sx of [0.2, -0.16]) {
    const m = peca('limpador_para_brisa', new THREE.BoxGeometry(0.55, 0.012, 0.018), mats.Plastico, sx * W, yLimp, zAbs(zPara + 0.004))
    m.rotation.y = 0.1
  }
  if (e.rack) {
    const comp = (zTetoF - zTetoT - 0.03) * L
    const zm = (zTetoF + zTetoT) / 2
    const xT = secao(zm)[NF + NE + NS1 + NS2 + NG][0]
    for (const sx of [1, -1]) peca('teto', new RoundedBoxGeometry(0.035, 0.035, comp, 2, 0.012), mats.Plastico, sx * xT * 0.8, H + 0.002, zAbs(zm))
  }
  if (e.moldura) {
    for (const zw of [zTras, zFrente]) {
      for (const sx of [1, -1]) {
        const l = sx > 0 ? 'esq' : 'dir'
        const m = peca(zw === zFrente ? `para_lama_dianteiro_${l}` : `lateral_traseira_${l}`, new THREE.TorusGeometry(R + 0.022, 0.032, 6, 32, Math.PI), mats.Plastico, sx * (W / 2) * 0.985, r, zAbs(zw))
        m.rotation.y = Math.PI / 2
        m.scale.set(1, 1, 1.4)
      }
    }
  }

  grupo.updateMatrixWorld(true)
  return grupo
}

function criarRoda(r: number, larg: number, mats: Mats, sx: number) {
  const g = new THREE.Group()
  const eixo = new THREE.Group() // montado no eixo Y, depois deitado no X
  const rAro = r * 0.64
  const perfil: THREE.Vector2[] = []
  for (let i = 0; i <= 20; i++) {
    const ang = Math.PI * (i / 20)
    const raio = rAro + (r - rAro) * (0.15 + 0.85 * Math.pow(Math.sin(ang), 0.35))
    perfil.push(new THREE.Vector2(raio, (larg / 2) * Math.cos(ang)))
  }
  eixo.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), mats.Pneu))
  eixo.add(new THREE.Mesh(new THREE.CylinderGeometry(rAro, rAro, larg * 0.82, 40, 1, true), mats.Roda))
  const fundo = new THREE.Mesh(new THREE.CircleGeometry(rAro * 0.98, 40), mats.Fundo)
  fundo.rotation.x = -Math.PI / 2
  fundo.position.y = -larg * 0.05
  eixo.add(fundo)
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(rAro * 0.78, rAro * 0.78, 0.02, 32), mats.Freio)
  disco.position.y = larg * 0.08
  eixo.add(disco)
  const pinca = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.05, 0.12, 2, 0.015), mats.Plastico)
  pinca.position.set(rAro * 0.62, larg * 0.12, 0)
  eixo.add(pinca)
  const forma = new THREE.Shape()
  forma.moveTo(-0.022, rAro * 0.2)
  forma.lineTo(0.022, rAro * 0.2)
  forma.lineTo(0.036, rAro * 0.97)
  forma.lineTo(-0.036, rAro * 0.97)
  forma.closePath()
  const geoRaio = new THREE.ExtrudeGeometry(forma, { depth: 0.025, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 })
  for (let k = 0; k < 10; k++) {
    const m = new THREE.Mesh(geoRaio, mats.Roda)
    m.rotation.set(-Math.PI / 2, 0, 0)
    const piv = new THREE.Group()
    piv.add(m)
    piv.rotation.y = Math.floor(k / 2) * ((Math.PI * 2) / 5) + (k % 2 ? 0.17 : -0.17)
    piv.position.y = larg * 0.3
    eixo.add(piv)
  }
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(rAro * 0.22, rAro * 0.24, 0.05, 24), mats.Roda)
  cubo.position.y = larg * 0.33
  eixo.add(cubo)
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(rAro * 0.1, rAro * 0.1, 0.055, 16), mats.Plastico)
  tampa.position.y = larg * 0.34
  eixo.add(tampa)
  eixo.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2
  g.add(eixo)
  return g
}
