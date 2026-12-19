import * as THREE from 'three'
import type { Atribuicao } from './models'

/**
 * Classifica um triângulo da carroceria numa peça, pela posição no carro.
 * f: 0 = traseira, 1 = frente · h: 0 = chão, 1 = teto · s: -1 = lado direito, +1 = lado esquerdo
 * n: normal da face no referencial do carro (x = esquerda, y = cima, z = frente)
 */
export function classificarRegiao(f: number, h: number, s: number, n: THREE.Vector3): string {
  const lado = s >= 0 ? 'esq' : 'dir'
  const nf = n.z
  const nh = n.y
  const ns = Math.abs(n.x)

  if (f > 0.8 && h < 0.45 && nf > 0.25) return 'para_choque_dianteiro'
  if (f < 0.12 && h < 0.5 && nf < -0.25) return 'para_choque_traseiro'
  if (nh > 0.55 && h > 0.3) {
    if (Math.abs(s) > 0.72) {
      if (f > 0.62) return `para_lama_dianteiro_${lado}`
      if (f < 0.38) return `lateral_traseira_${lado}`
    }
    if (f > 0.62) return 'capo'
    if (f < 0.25) return 'tampa_traseira'
    return 'teto'
  }
  if (nf < -0.5 && f < 0.2) return 'tampa_traseira'
  if (ns > 0.45 || Math.abs(s) > 0.7) {
    if (h < 0.3 && f > 0.25 && f < 0.7) return `soleira_${lado}`
    if (f > 0.62) return `para_lama_dianteiro_${lado}`
    if (f < 0.38) return `lateral_traseira_${lado}`
    if (h < 0.3) return `soleira_${lado}`
    return `coluna_${lado}`
  }
  if (f > 0.75) return h < 0.45 ? 'para_choque_dianteiro' : 'capo'
  if (f < 0.25) return h < 0.45 ? 'para_choque_traseiro' : 'tampa_traseira'
  return h < 0.3 ? `soleira_${lado}` : `coluna_${lado}`
}

export type Limites = { min: THREE.Vector3; max: THREE.Vector3; centro: THREE.Vector3 }

/** Divide uma malha em sub-malhas, uma por peça, de acordo com a atribuição ('auto' ou 'lado:base'). */
export function dividirMalha(mesh: THREE.Mesh, atrib: Atribuicao, lim: Limites): Map<string, THREE.BufferGeometry> {
  const geo = mesh.geometry
  const pos = geo.getAttribute('position')
  const index = geo.getIndex()
  const nTri = index ? index.count / 3 : pos.count / 3
  const idx = (i: number) => (index ? index.getX(i) : i)

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const centro = new THREE.Vector3(), normal = new THREE.Vector3()
  const ab = new THREE.Vector3(), ac = new THREE.Vector3()
  const m = mesh.matrixWorld
  const tam = new THREE.Vector3().subVectors(lim.max, lim.min)
  const meiaLargura = Math.max(tam.x / 2, 1e-6)
  const baseLado = atrib.startsWith('lado:') ? atrib.slice(5) : null

  const grupos = new Map<string, number[]>()
  for (let t = 0; t < nTri; t++) {
    const i0 = idx(t * 3), i1 = idx(t * 3 + 1), i2 = idx(t * 3 + 2)
    a.fromBufferAttribute(pos, i0).applyMatrix4(m)
    b.fromBufferAttribute(pos, i1).applyMatrix4(m)
    c.fromBufferAttribute(pos, i2).applyMatrix4(m)
    centro.copy(a).add(b).add(c).divideScalar(3)
    const s = (centro.x - lim.centro.x) / meiaLargura
    let peca: string
    if (baseLado) {
      peca = `${baseLado}_${s >= 0 ? 'esq' : 'dir'}`
    } else {
      ab.subVectors(b, a)
      ac.subVectors(c, a)
      normal.crossVectors(ab, ac)
      if (normal.lengthSq() < 1e-20) normal.set(0, 1, 0)
      normal.normalize()
      const f = (centro.z - lim.min.z) / Math.max(tam.z, 1e-6)
      const h = (centro.y - lim.min.y) / Math.max(tam.y, 1e-6)
      peca = classificarRegiao(f, h, s, normal)
    }
    let lista = grupos.get(peca)
    if (!lista) grupos.set(peca, (lista = []))
    lista.push(i0, i1, i2)
  }

  const out = new Map<string, THREE.BufferGeometry>()
  for (const [peca, ids] of grupos) {
    const g = new THREE.BufferGeometry()
    for (const nome of Object.keys(geo.attributes)) g.setAttribute(nome, geo.getAttribute(nome))
    const Arr = pos.count > 65535 ? Uint32Array : Uint16Array
    g.setIndex(new THREE.BufferAttribute(new Arr(ids), 1))
    g.computeBoundingBox()
    g.computeBoundingSphere()
    out.set(peca, g)
  }
  return out
}
