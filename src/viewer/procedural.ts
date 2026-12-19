import * as THREE from 'three'

/**
 * Gerador de carros 3D no navegador, por carroceria, já dividido em peças com o ID da taxonomia.
 * Não copia o desenho de nenhuma montadora: é uma forma genérica de hatch, sedã, SUV ou picape
 * nas medidas aproximadas do carro escolhido, sem logotipos.
 */
export type Carroceria = 'hatch' | 'sedan' | 'suv' | 'picape_simples' | 'picape_dupla'

export type ParamsCarro = {
  carroceria: Carroceria
  comprimento: number
  largura: number
  altura: number
  entreEixos: number
  raioRoda?: number
  vaoLivre?: number
}

type Perfil = {
  /** linha de cima: [z normalizado (0 = traseira, 1 = frente), altura relativa, peça do trecho que termina aqui] */
  topo: [number, number, string][]
  cintura: number // linha de base dos vidros (fração da altura)
  vidros: [number, number] // faixa em z com vidros laterais
  portaDianteira: [number, number]
  portaTraseira?: [number, number]
  traseiraCacamba?: boolean
}

function perfil(c: Carroceria): Perfil {
  switch (c) {
    case 'sedan':
      return {
        topo: [[0, 0.5, ''], [0.025, 0.66, 'tampa_traseira'], [0.17, 0.69, 'tampa_traseira'], [0.33, 0.97, 'vidro_traseiro'], [0.38, 1, 'teto'], [0.585, 1, 'teto'], [0.735, 0.665, 'para_brisa'], [0.985, 0.55, 'capo'], [1, 0.44, 'capo']],
        cintura: 0.6, vidros: [0.25, 0.69], portaDianteira: [0.535, 0.725], portaTraseira: [0.35, 0.535],
      }
    case 'suv':
      return {
        topo: [[0, 0.48, ''], [0.02, 0.64, 'tampa_traseira'], [0.075, 0.95, 'vidro_traseiro'], [0.12, 1, 'teto'], [0.6, 1, 'teto'], [0.725, 0.72, 'para_brisa'], [0.985, 0.62, 'capo'], [1, 0.5, 'capo']],
        cintura: 0.6, vidros: [0.1, 0.685], portaDianteira: [0.5, 0.715], portaTraseira: [0.285, 0.5],
      }
    case 'picape_dupla':
      return {
        topo: [[0, 0.52, ''], [0.012, 0.6, 'tampa_cacamba'], [0.325, 0.6, 'cacamba'], [0.334, 0.66, 'vidro_traseiro'], [0.342, 0.97, 'vidro_traseiro'], [0.36, 1, 'teto'], [0.6, 1, 'teto'], [0.73, 0.71, 'para_brisa'], [0.985, 0.6, 'capo'], [1, 0.48, 'capo']],
        cintura: 0.64, vidros: [0.37, 0.69], portaDianteira: [0.525, 0.725], portaTraseira: [0.34, 0.525], traseiraCacamba: true,
      }
    case 'picape_simples':
      return {
        topo: [[0, 0.52, ''], [0.012, 0.6, 'tampa_cacamba'], [0.42, 0.6, 'cacamba'], [0.429, 0.66, 'vidro_traseiro'], [0.437, 0.97, 'vidro_traseiro'], [0.455, 1, 'teto'], [0.6, 1, 'teto'], [0.73, 0.69, 'para_brisa'], [0.985, 0.57, 'capo'], [1, 0.46, 'capo']],
        cintura: 0.64, vidros: [0.465, 0.69], portaDianteira: [0.47, 0.725], traseiraCacamba: true,
      }
    default:
      return {
        topo: [[0, 0.5, ''], [0.03, 0.68, 'tampa_traseira'], [0.14, 0.93, 'vidro_traseiro'], [0.21, 1, 'teto'], [0.55, 1, 'teto'], [0.72, 0.66, 'para_brisa'], [0.985, 0.54, 'capo'], [1, 0.43, 'capo']],
        cintura: 0.58, vidros: [0.17, 0.67], portaDianteira: [0.5, 0.705], portaTraseira: [0.29, 0.5],
      }
  }
}

function interpTopo(t: Perfil['topo'], z: number): { y: number; parte: string } {
  for (let i = 1; i < t.length; i++) {
    if (z <= t[i][0] || i === t.length - 1) {
      const [z0, y0] = t[i - 1]
      const [z1, y1, parte] = t[i]
      const k = z1 > z0 ? Math.min(1, Math.max(0, (z - z0) / (z1 - z0))) : 1
      const s = k * k * (3 - 2 * k) * 0.35 + k * 0.65 // leve suavização
      return { y: y0 + (y1 - y0) * s, parte }
    }
  }
  return { y: t[t.length - 1][1], parte: t[t.length - 1][2] }
}

export const MATERIAIS = () => ({
  Pintura: new THREE.MeshPhysicalMaterial({ name: 'Pintura', color: '#b3121e', metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
  Vidro: new THREE.MeshPhysicalMaterial({ name: 'Vidro', color: '#0f151d', metalness: 0.3, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }),
  Plastico: new THREE.MeshStandardMaterial({ name: 'Plastico', color: '#1c1e22', roughness: 0.75, side: THREE.DoubleSide }),
  Farol: new THREE.MeshPhysicalMaterial({ name: 'Farol', color: '#e8eef5', metalness: 0.85, roughness: 0.08, emissive: '#5b6470', emissiveIntensity: 0.25, side: THREE.DoubleSide }),
  Lanterna: new THREE.MeshPhysicalMaterial({ name: 'Lanterna', color: '#e0242e', metalness: 0.1, roughness: 0.1, emissive: '#6a0610', emissiveIntensity: 1, side: THREE.DoubleSide }),
  Capota: new THREE.MeshStandardMaterial({ name: 'Capota', color: '#24262a', roughness: 0.85, side: THREE.DoubleSide }),
  Pneu: new THREE.MeshStandardMaterial({ name: 'Pneu', color: '#191919', roughness: 0.92 }),
  Roda: new THREE.MeshStandardMaterial({ name: 'Roda', color: '#c9cdd3', metalness: 0.9, roughness: 0.28 }),
  Placa: new THREE.MeshStandardMaterial({ name: 'Placa', color: '#f4f6f8', roughness: 0.5 }),
  Fundo: new THREE.MeshStandardMaterial({ name: 'Fundo', color: '#111214', roughness: 0.9, side: THREE.DoubleSide }),
})

const materialDaParte = (p: string): string => {
  if (p.startsWith('vidro') || p === 'para_brisa') return 'Vidro'
  if (p.startsWith('farol')) return 'Farol'
  if (p.startsWith('lanterna')) return 'Lanterna'
  if (p === 'grade_dianteira' || p.startsWith('coluna')) return 'Plastico'
  if (p === 'cacamba') return 'Capota'
  if (p === '__fundo') return 'Fundo'
  return 'Pintura'
}

export function gerarCarro(params: ParamsCarro): THREE.Group {
  const L = params.comprimento, W = params.largura, H = params.altura
  const pf = perfil(params.carroceria)
  const grande = params.carroceria !== 'hatch' && params.carroceria !== 'sedan'
  const r = params.raioRoda ?? (grande ? 0.34 : 0.3)
  const c = params.vaoLivre ?? (grande ? 0.2 : 0.15)
  const balanco = L - params.entreEixos
  const zTras = (balanco * 0.44) / L
  const zFrente = 1 - (balanco * 0.56) / L
  const larguraPneu = grande ? 0.24 : 0.2
  const raioCaixa = r * 1.14
  const mats = MATERIAIS()
  const zAbs = (zn: number) => (zn - 0.5) * L

  // ---- estações ao longo do comprimento (mais densas nas quinas do perfil)
  const est = new Set<number>()
  for (let i = 0; i <= 90; i++) est.add(i / 90)
  for (const [z] of pf.topo) for (const d of [-0.004, 0, 0.004]) est.add(Math.min(1, Math.max(0, z + d)))
  for (const zw of [zTras, zFrente]) for (let k = -12; k <= 12; k++) est.add(zw + (k / 12) * (raioCaixa / L) * 1.05)
  for (const z of [...pf.portaDianteira, ...(pf.portaTraseira ?? []), ...pf.vidros]) est.add(z)
  const zs = [...est].filter((z) => z >= 0 && z <= 1).sort((a, b) => a - b)

  const yBase = (zn: number) => c + 0.1 * Math.pow(Math.max(0, Math.abs(zn - 0.5) * 2 - 0.82) / 0.18, 2)
  const planta = (zn: number) => 0.84 + 0.16 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * zn - 1, 10)))
  const cinturaAbs = pf.cintura * H

  // ---- anel (seção transversal) superelíptico com recolhimento acima da cintura
  const K = 40 // pontos por meio anel
    function secao(zn: number) {
    const top = interpTopo(pf.topo, zn).y * H
    const bot = yBase(zn)
    const meia = (W / 2) * planta(zn)
    const bc = Math.min(top - 0.07, cinturaAbs)
    const g = Math.max(0, top - bc)
    const k = Math.min(1, g / (0.3 * H))
    const xT = meia * (1 - 0.3 * k)
    const ym = bot + 0.5 * (bc - bot)
    // polilinha densa: canto inferior, lateral reta, vidro/ombro e teto
    const densa: [number, number][] = []
    const N1 = 24
    for (let i = 0; i <= N1; i++) {
      const th = -Math.PI / 2 + (Math.PI / 2) * (i / N1)
      const ex = Math.pow(Math.abs(Math.cos(th)), 2 / 4)
      const ey = -Math.pow(Math.abs(Math.sin(th)), 2 / 4)
      densa.push([meia * ex, ym + (ym - bot) * ey])
    }
    densa.push([meia, bc])
    const P0: [number, number] = [meia, bc]
    const P1: [number, number] = [meia + 0.88 * (xT - meia), bc + 0.88 * (top - bc)]
    const P2: [number, number] = [xT * 0.4, top + 0.012]
    const P3: [number, number] = [0, top + 0.015]
    for (let i = 1; i <= 40; i++) {
      const t = i / 40, u = 1 - t
      densa.push([
        u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0],
        u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1],
      ])
    }
    // reamostra por comprimento de arco em K+1 pontos (mesma topologia em todas as estações)
    const acum = [0]
    for (let i = 1; i < densa.length; i++) acum.push(acum[i - 1] + Math.hypot(densa[i][0] - densa[i - 1][0], densa[i][1] - densa[i - 1][1]))
    const total = acum[acum.length - 1]
    const pts: [number, number][] = []
    let j = 1
    for (let i = 0; i <= K; i++) {
      const alvo = (total * i) / K
      while (j < acum.length - 1 && acum[j] < alvo) j++
      const t = (alvo - acum[j - 1]) / Math.max(1e-9, acum[j] - acum[j - 1])
      pts.push([densa[j - 1][0] + (densa[j][0] - densa[j - 1][0]) * t, densa[j - 1][1] + (densa[j][1] - densa[j - 1][1]) * t])
    }
    pts[0] = [0, bot]
    pts[K] = [0, top + 0.015]
    return pts
  }

  // ---- vértices: corpo + tampas frontal e traseira
  const pos: number[] = []
  const anel = 2 * K // pontos por anel fechado (sem repetir)
  const idxAnel: number[][] = []
  for (const zn of zs) {
    const pts = secao(zn)
    const base = pos.length / 3
    const z = zAbs(zn)
    // direita (x negativo) de baixo para cima, depois esquerda de cima para baixo
    for (let i = 0; i < K; i++) pos.push(-pts[i][0], pts[i][1], z)
    for (let i = K; i > 0; i--) pos.push(pts[i][0], pts[i][1], z)
    idxAnel.push(Array.from({ length: anel }, (_, j) => base + j))
  }
  const quads: [number, number, number, number][] = []
  for (let s = 0; s < zs.length - 1; s++) {
    for (let j = 0; j < anel; j++) {
      const a = idxAnel[s][j], b = idxAnel[s][(j + 1) % anel], cc = idxAnel[s + 1][(j + 1) % anel], d = idxAnel[s + 1][j]
      quads.push([a, d, cc, b])
    }
  }
  // tampas: anéis concêntricos até o centro
  function tampa(s: number, sentido: 1 | -1) {
    const anelExt = idxAnel[s]
    let anterior = anelExt
    const cx = 0
    let cy = 0
    for (const i of anelExt) cy += pos[i * 3 + 1]
    cy /= anelExt.length
    const z0 = pos[anelExt[0] * 3 + 2]
    const passos = [0.82, 0.62, 0.4, 0.18]
    for (const k of passos) {
      const base = pos.length / 3
      for (const i of anelExt) {
        pos.push(cx + (pos[i * 3] - cx) * k, cy + (pos[i * 3 + 1] - cy) * k, z0 + sentido * 0.06 * (1 - k * k))
      }
      const atual = Array.from({ length: anel }, (_, j) => base + j)
      for (let j = 0; j < anel; j++) {
        const a = anterior[j], b = anterior[(j + 1) % anel], cc = atual[(j + 1) % anel], d = atual[j]
        quads.push(sentido > 0 ? [a, b, cc, d] : [a, d, cc, b])
      }
      anterior = atual
    }
    const centro = pos.length / 3
    pos.push(cx, cy, z0 + sentido * 0.06)
    for (let j = 0; j < anel; j++) {
      const a = anterior[j], b = anterior[(j + 1) % anel]
      quads.push(sentido > 0 ? [a, b, centro, centro] : [a, centro, centro, b])
    }
  }
  tampa(zs.length - 1, 1)
  tampa(0, -1)

  // ---- classificação de cada quad numa peça
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
  const lado = (x: number) => (x >= 0 ? 'esq' : 'dir')
  const temPortaTras = !!pf.portaTraseira
  const zN = (z: number) => z / L + 0.5

  function classificar(q: [number, number, number, number]): string | null {
    const [a, b, cc, d] = q.map(v)
    const cen = a.clone().add(b).add(cc).add(d).multiplyScalar(0.25)
    const nrm = new THREE.Vector3().crossVectors(cc.clone().sub(a), d.clone().sub(b))
    if (nrm.lengthSq() < 1e-14) nrm.crossVectors(b.clone().sub(a), cc.clone().sub(a))
    nrm.normalize()
    // garante normal para fora
    const fora = new THREE.Vector3(cen.x, cen.y - H * 0.45, Math.abs(cen.z) > L * 0.47 ? cen.z : 0)
    if (nrm.dot(fora) < 0) nrm.negate()
    const z = zN(cen.z), yf = cen.y / H, ax = Math.abs(cen.x), l = lado(cen.x)

    // caixas de roda: abre o buraco
    for (const zw of [zTras, zFrente]) {
      const dz = (z - zw) * L, dy = cen.y - r
      if (dz * dz + dy * dy < raioCaixa * raioCaixa && ax > W / 2 - larguraPneu * 1.6) return null
    }
    if (nrm.y < -0.5) return '__fundo'
    const pcTopo = 0.37
    if (z > 0.9 && yf < pcTopo) return 'para_choque_dianteiro'
    if (z < 0.1 && yf < pcTopo + 0.03) return 'para_choque_traseiro'
    if (z > 0.962 && yf > 0.42 && yf < 0.57 && ax > W * 0.3) return `farol_${l}`
    if (z < 0.05 && yf > 0.45 && yf < 0.66 && ax > W * 0.27) return pf.traseiraCacamba ? `lanterna_${l}` : `lanterna_${l}`
    const ponta = Math.abs(nrm.z) > Math.abs(nrm.x)
    if (z > 0.95 && ponta && nrm.y < 0.5) return yf < 0.6 ? 'grade_dianteira' : 'capo'
    if (z < 0.05 && ponta && nrm.y < 0.5) return pf.traseiraCacamba ? 'tampa_cacamba' : 'tampa_traseira'
    if (nrm.y > 0.72 || ponta) {
      const t = interpTopo(pf.topo, z).parte
      return t || (pf.traseiraCacamba ? 'tampa_cacamba' : 'tampa_traseira')
    }
    // laterais
    if (cen.y > cinturaAbs) {
      const [v0, v1] = pf.vidros
      if (z < v0 || z > v1) return `coluna_${l}`
      const bandaB = temPortaTras ? pf.portaTraseira![1] : -1
      if (Math.abs(z - bandaB) < 0.014) return `coluna_${l}`
      if (temPortaTras && Math.abs(z - pf.portaTraseira![0]) < 0.01 && pf.portaTraseira![0] > v0 + 0.02) return `coluna_${l}`
      return z > (temPortaTras ? bandaB : pf.portaDianteira[0]) ? `vidro_porta_${l}` : `vidro_lateral_traseiro_${l}`
    }
    if (yf < 0.24 && z > zTras + raioCaixa / L && z < zFrente - raioCaixa / L) return `soleira_${l}`
    if (z > pf.portaDianteira[1]) return `para_lama_dianteiro_${l}`
    if (z > pf.portaDianteira[0]) return `porta_dianteira_${l}`
    if (pf.portaTraseira && z > pf.portaTraseira[0]) return `porta_traseira_${l}`
    return `lateral_traseira_${l}`
  }

  const partes = new Map<string, number[]>()
  const parteQuad: (string | null)[] = []
  for (const q of quads) {
    const p = classificar(q)
    parteQuad.push(p)
    if (!p) continue
    let l = partes.get(p)
    if (!l) partes.set(p, (l = []))
    const [a, b, cc, d] = q
    if (cc === d) l.push(a, b, cc)
    else if (b === cc) l.push(a, b, d)
    else l.push(a, b, cc, a, cc, d)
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
  for (const [p, ids] of partes) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', geoBase.getAttribute('position'))
    g.setAttribute('normal', geoBase.getAttribute('normal'))
    g.setIndex(ids)
    g.computeBoundingSphere()
    const m = new THREE.Mesh(g, mats[materialDaParte(p) as keyof typeof mats])
    m.name = p
    m.userData.parte = p.startsWith('__') ? undefined : p
    grupo.add(m)
  }

  // ---- linhas de junção entre peças (frisos)
  const seg: number[] = []
  const vizinhos = (s: number, j: number) => s * anel + j
  const nAneis = zs.length - 1
  const normal = geoBase.getAttribute('normal')
  const pushAresta = (i0: number, i1: number) => {
    for (const i of [i0, i1]) seg.push(pos[i * 3] + normal.getX(i) * 0.003, pos[i * 3 + 1] + normal.getY(i) * 0.003, pos[i * 3 + 2] + normal.getZ(i) * 0.003)
  }
  for (let s = 0; s < nAneis; s++) {
    for (let j = 0; j < anel; j++) {
      const p = parteQuad[vizinhos(s, j)]
      if (!p) continue
      const pj = parteQuad[vizinhos(s, (j + 1) % anel)]
      if (pj && pj !== p) pushAresta(idxAnel[s][(j + 1) % anel], idxAnel[s + 1][(j + 1) % anel])
      if (s + 1 < nAneis) {
        const ps = parteQuad[vizinhos(s + 1, j)]
        if (ps && ps !== p) pushAresta(idxAnel[s + 1][j], idxAnel[s + 1][(j + 1) % anel])
      }
    }
  }
  const linhas = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)),
    new THREE.LineBasicMaterial({ color: '#000000', transparent: true, opacity: 0.45 }),
  )
  linhas.name = '__frisos'
  grupo.add(linhas)

  // ---- rodas, caixas de roda, retrovisores, maçanetas, placas, limpadores
  const meiaLarg = (zn: number, y: number) => {
    const pts = secao(zn)
    let melhor = pts[0]
    for (const p of pts) if (Math.abs(p[1] - y) < Math.abs(melhor[1] - y) && p[1] <= interpTopo(pf.topo, zn).y * H) melhor = p
    return melhor[0]
  }
  const nomesRoda: Record<string, string> = { tf: 'roda_traseira', df: 'roda_dianteira' }
  for (const [chave, zw] of [['tf', zTras], ['df', zFrente]] as const) {
    for (const sx of [1, -1]) {
      const g = new THREE.Group()
      g.name = `${nomesRoda[chave]}_${sx > 0 ? 'esq' : 'dir'}`
      g.userData.parte = g.name
      const perfilPneu: THREE.Vector2[] = []
      const rr = r * 0.66
      for (let i = 0; i <= 16; i++) {
        const t = (i / 16) * Math.PI
        perfilPneu.push(new THREE.Vector2(rr + (r - rr) * Math.sin(t) * 1 + 0.0, (larguraPneu / 2) * Math.cos(t)))
      }
      const eixo = new THREE.Group() // montado com eixo Y e depois deitado no eixo X
      eixo.add(new THREE.Mesh(new THREE.LatheGeometry(perfilPneu, 40), mats.Pneu))
      eixo.add(new THREE.Mesh(new THREE.CylinderGeometry(rr * 1.02, rr * 1.02, larguraPneu * 0.7, 36), mats.Roda))
      const cubo = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.22, rr * 0.22, larguraPneu * 0.2, 16), mats.Plastico)
      cubo.position.y = larguraPneu * 0.38
      eixo.add(cubo)
      for (let k = 0; k < 5; k++) {
        const raio = new THREE.Mesh(new THREE.BoxGeometry(rr * 0.2, larguraPneu * 0.1, rr * 1.75), mats.Plastico)
        raio.position.y = larguraPneu * 0.36
        raio.rotation.y = (k / 5) * Math.PI
        eixo.add(raio)
      }
      eixo.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2
      g.add(eixo)
      g.position.set(sx * (W / 2 - larguraPneu / 2 - 0.035), r, zAbs(zw))
      grupo.add(g)

      const forro = new THREE.Mesh(new THREE.CylinderGeometry(raioCaixa * 0.98, raioCaixa * 0.98, larguraPneu * 1.5, 24, 1, true, 0, Math.PI), mats.Fundo)
      forro.rotation.z = Math.PI / 2
      forro.position.set(sx * (W / 2 - larguraPneu * 0.8), r, zAbs(zw))
      forro.name = '__forro'
      grupo.add(forro)
    }
  }

  const caixa = (nome: string, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    m.name = nome
    m.userData.parte = nome
    grupo.add(m)
    return m
  }
  const zRetro = pf.vidros[1] - 0.012
  for (const sx of [1, -1]) {
    const l = sx > 0 ? 'esq' : 'dir'
    const x = meiaLarg(zRetro, cinturaAbs + 0.05)
    caixa(`retrovisor_${l}`, mats.Pintura, 0.1, 0.09, 0.16, sx * (x + 0.07), cinturaAbs + 0.07, zAbs(zRetro))
    const zMac = pf.portaDianteira[0] + 0.03
    caixa(`macaneta_${l}`, mats.Plastico, 0.02, 0.025, 0.12, sx * (meiaLarg(zMac, cinturaAbs - 0.07) + 0.006), cinturaAbs - 0.07, zAbs(zMac))
    if (pf.portaTraseira) {
      const z2 = pf.portaTraseira[0] + 0.03
      caixa(`macaneta_${l}`, mats.Plastico, 0.02, 0.025, 0.12, sx * (meiaLarg(z2, cinturaAbs - 0.07) + 0.006), cinturaAbs - 0.07, zAbs(z2))
    }
  }
  caixa('placa', mats.Placa, 0.4, 0.13, 0.015, 0, 0.27 * H, L / 2 + 0.065)
  caixa('placa', mats.Placa, 0.4, 0.13, 0.015, 0, 0.44 * H, -L / 2 - 0.065)
  const zLimp = interpTopo(pf.topo, 0.995).y > 0 ? pf.topo.find((t) => t[2] === 'para_brisa')![0] - 0.005 : 0.7
  const yLimp = interpTopo(pf.topo, zLimp).y * H + 0.015
  for (const sx of [0.22, -0.18]) {
    const m = caixa('limpador_para_brisa', mats.Plastico, 0.55, 0.015, 0.02, sx * W, yLimp, zAbs(zLimp))
    m.rotation.y = 0.12
  }

  // junta as malhas com o mesmo nome de peça (ex.: duas maçanetas do mesmo lado)
  grupo.updateMatrixWorld(true)
  return grupo
}
