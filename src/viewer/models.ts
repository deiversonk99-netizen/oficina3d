// Registro dos modelos-base 3D. Cada modelo traz o mapa "objeto do GLB -> peça".
// Atribuições possíveis:
//   'pecaId'          a malha inteira é essa peça
//   'lado:base'       divide a malha por lado (base_esq / base_dir), ex.: 'lado:farol'
//   'auto'            divide a malha por região (frente, topo, laterais, traseira)
//   'ignorar'         a malha aparece mas não é clicável (interior, motor, chassi)
import type { ParamsCarro } from './procedural'

export type Atribuicao = string

export type ModeloBase = {
  id: string
  nome: string
  carroceria: string
  marca?: string
  /** arquivo GLB, ou ... */
  url?: string
  /** ... modelo gerado no navegador por carroceria */
  gerador?: ParamsCarro
  credito: string
  licenca: string
  licencaUrl: string
  fonteUrl: string
  /** eixo que aponta para a frente do carro e eixo "para cima" no arquivo */
  frente: [number, number, number]
  cima: [number, number, number]
  /** materiais que recebem a cor do carro do cliente */
  materialPintura: RegExp
  mapa: Record<string, Atribuicao>
  /** atribuição para objetos que não estão no mapa */
  padrao: Atribuicao
}

const portas = (L: 'L' | 'R') => {
  const s = L === 'L' ? 'esq' : 'dir'
  return {
    [`BodyDoor${L}Color1`]: `porta_dianteira_${s}`,
    [`BodyDoor${L}Color2`]: `porta_dianteira_${s}`,
    [`BodyDoor${L}Handle01`]: `macaneta_${s}`,
    [`BodyDoor${L}Handle02`]: `macaneta_${s}`,
    [`BodyDoor${L}Mirror`]: `retrovisor_${s}`,
    [`BodyDoor${L}MirrorColor1`]: `retrovisor_${s}`,
    [`BodyDoor${L}MirrorColor2`]: `retrovisor_${s}`,
    [`BodyDoor${L}Window`]: `vidro_porta_${s}`,
    [`BodyDoor${L}WindowGasket`]: `vidro_porta_${s}`,
  }
}

export const MODELOS: ModeloBase[] = [
  {
    id: 'hatch-concept',
    nome: 'Hatch compacto (modelo de teste)',
    carroceria: 'Hatch',
    url: '/models/car-concept.glb',
    credito: 'Car Concept, Khronos Group (a partir de modelo em domínio público de "Unity Fan")',
    licenca: 'CC BY 4.0',
    licencaUrl: 'https://creativecommons.org/licenses/by/4.0/',
    fonteUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept',
    frente: [0, 0, 1],
    cima: [0, 1, 0],
    materialPintura: /^Paint 1/i,
    padrao: 'ignorar',
    mapa: {
      BodyUnderside: 'ignorar',
      Engine: 'ignorar',
      Axles: 'ignorar',
      BodyWindshield: 'para_brisa',
      BodyWindshieldGasket: 'para_brisa',
      BodyWindshieldWipers: 'limpador_para_brisa',
      BodyWindshieldWipersBase: 'limpador_para_brisa',
      License_Plate: 'placa',
      BodyRoofPanel: 'teto',
      BodyRearPanelsColor1: 'auto',
      BodyWindowsRearSides: 'lado:vidro_lateral_traseiro',
      BodyTurnsignalsRear: 'lado:lanterna',
      BodyTaillightsPanels: 'lado:lanterna',
      BodyTaillights: 'lado:lanterna',
      BodyRearwindow: 'vidro_traseiro',
      BodyPillars: 'auto',
      BodyPanelsColor2: 'auto',
      BodyHood: 'auto',
      BodyHoodInterior01: 'capo',
      BodyHoodInterior02: 'capo',
      BodyHoodUnder: 'capo',
      BodyHoodTopgrill: 'grade_dianteira',
      BodyHeadlights: 'lado:farol',
      ...portas('L'),
      ...portas('R'),
      WheelFrontL: 'roda_dianteira_esq',
      WheelFrontR: 'roda_dianteira_dir',
      WheelRearL: 'roda_traseira_esq',
      WheelRearR: 'roda_traseira_dir',
    },
  },
]

const GERADO = {
  credito: 'Modelo genérico gerado pelo próprio sistema nas medidas aproximadas do carro, sem logotipo e sem copiar o desenho da montadora',
  licenca: 'Próprio',
  licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  fonteUrl: 'https://github.com/',
  frente: [0, 0, 1] as [number, number, number],
  cima: [0, 1, 0] as [number, number, number],
  materialPintura: /^Pintura$/,
  mapa: {},
  padrao: 'ignorar',
}

const NOME_CARROCERIA = { hatch: 'Hatch', sedan: 'Sedã', suv: 'SUV', picape_simples: 'Picape', picape_dupla: 'Picape cabine dupla' }

// Medidas aproximadas (comprimento, largura, altura, entre-eixos em metros).
const POPULARES: [string, string, string, ParamsCarro][] = [
  ['vw-gol', 'Volkswagen', 'Gol', { carroceria: 'hatch', comprimento: 3.89, largura: 1.66, altura: 1.46, entreEixos: 2.47, estilo: { capo: 0.26, parabrisa: 0.15, vidroTras: 0.09, alturaTampa: 0.72, tetoTras: 0.96, cinturaF: 0.58, cinturaT: 0.6, recolhimento: 0.24, arredFrente: 0.1, larguraGrade: 0.38 } }],
  ['vw-polo', 'Volkswagen', 'Polo', { carroceria: 'hatch', comprimento: 4.07, largura: 1.75, altura: 1.47, entreEixos: 2.57, estilo: { capo: 0.25, parabrisa: 0.18, vidroTras: 0.14, alturaTampa: 0.68, tetoTras: 0.92, alturaBico: 0.53, cinturaF: 0.59, cinturaT: 0.66, recolhimento: 0.3, arredFrente: 0.14, larguraGrade: 0.4, faixaFarol: [0.45, 1] } }],
  ['vw-virtus', 'Volkswagen', 'Virtus', { carroceria: 'sedan', comprimento: 4.48, largura: 1.75, altura: 1.48, entreEixos: 2.65, estilo: { vidroTras: 0.17, tampa: 0.16, alturaTampa: 0.68, alturaBico: 0.53, cinturaT: 0.66, recolhimento: 0.3, faixaFarol: [0.45, 1], larguraGrade: 0.4 } }],
  ['vw-tcross', 'Volkswagen', 'T-Cross', { carroceria: 'suv', comprimento: 4.2, largura: 1.76, altura: 1.57, entreEixos: 2.65, estilo: { alturaCapo: 0.7, alturaBico: 0.66, vidroTras: 0.07, faixaFarol: [0.45, 1], larguraGrade: 0.42 } }],
  ['vw-saveiro', 'Volkswagen', 'Saveiro', { carroceria: 'picape_simples', comprimento: 4.49, largura: 1.71, altura: 1.5, entreEixos: 2.75, raioRoda: 0.31, estilo: { alturaCapo: 0.64, alturaBico: 0.56, larguraGrade: 0.38, faixaFarol: [0.45, 1] } }],
  ['renault-kwid', 'Renault', 'Kwid', { carroceria: 'hatch', comprimento: 3.68, largura: 1.58, altura: 1.47, entreEixos: 2.42, vaoLivre: 0.18, estilo: { capo: 0.24, parabrisa: 0.15, vidroTras: 0.08, alturaCapo: 0.7, alturaBico: 0.66, alturaTampa: 0.7, tetoTras: 0.95, cinturaF: 0.62, cinturaT: 0.64, moldura: true, larguraGrade: 0.46, faixaFarol: [0.3, 1] } }],
  ['renault-sandero', 'Renault', 'Sandero', { carroceria: 'hatch', comprimento: 4.07, largura: 1.73, altura: 1.52, entreEixos: 2.59, estilo: { vidroTras: 0.1, alturaCapo: 0.66, alturaBico: 0.6, alturaTampa: 0.71, faixaFarol: [0.3, 1], larguraGrade: 0.44 } }],
  ['renault-logan', 'Renault', 'Logan', { carroceria: 'sedan', comprimento: 4.36, largura: 1.73, altura: 1.52, entreEixos: 2.63, estilo: { vidroTras: 0.12, tampa: 0.19, alturaTampa: 0.7, alturaCapo: 0.66, alturaBico: 0.6, tetoTras: 0.97, recolhimento: 0.22, faixaFarol: [0.3, 1], larguraGrade: 0.44 } }],
  ['renault-duster', 'Renault', 'Duster', { carroceria: 'suv', comprimento: 4.38, largura: 1.83, altura: 1.69, entreEixos: 2.67, estilo: { alturaCapo: 0.74, alturaBico: 0.7, vidroTras: 0.06, recolhimento: 0.2, larguraGrade: 0.48, faixaFarol: [0.3, 1], arredFrente: 0.08 } }],
  ['renault-oroch', 'Renault', 'Oroch', { carroceria: 'picape_dupla', comprimento: 4.7, largura: 1.82, altura: 1.69, entreEixos: 2.83, estilo: { alturaCapo: 0.72, alturaBico: 0.68, tampa: 0.29, larguraGrade: 0.48, faixaFarol: [0.3, 1] } }],
  ['ford-ka', 'Ford', 'Ka', { carroceria: 'hatch', comprimento: 3.94, largura: 1.7, altura: 1.52, entreEixos: 2.49, estilo: { capo: 0.26, parabrisa: 0.17, vidroTras: 0.12, alturaBico: 0.55, alturaTampa: 0.7, larguraGrade: 0.34, cinturaT: 0.66, recolhimento: 0.29 } }],
  ['ford-ka-sedan', 'Ford', 'Ka Sedan', { carroceria: 'sedan', comprimento: 4.27, largura: 1.7, altura: 1.52, entreEixos: 2.49, estilo: { vidroTras: 0.14, tampa: 0.16, alturaBico: 0.55, larguraGrade: 0.34, cinturaT: 0.66 } }],
  ['ford-ecosport', 'Ford', 'EcoSport', { carroceria: 'suv', comprimento: 4.25, largura: 1.77, altura: 1.69, entreEixos: 2.52, estilo: { alturaCapo: 0.72, alturaBico: 0.68, vidroTras: 0.04, tetoTras: 0.98, arredTras: 0.05, larguraGrade: 0.4 } }],
  ['ford-ranger', 'Ford', 'Ranger', { carroceria: 'picape_dupla', comprimento: 5.36, largura: 1.86, altura: 1.82, entreEixos: 3.22, raioRoda: 0.38, vaoLivre: 0.23, estilo: { alturaCapo: 0.78, alturaBico: 0.76, tampa: 0.3, larguraGrade: 0.55, arredFrente: 0.07, faixaFarol: [0.35, 1], recolhimento: 0.16 } }],
]

const GENERICOS: [string, string, ParamsCarro][] = [
  ['generico-hatch', 'Hatch genérico', { carroceria: 'hatch', comprimento: 4.0, largura: 1.72, altura: 1.48, entreEixos: 2.55 }],
  ['generico-sedan', 'Sedã genérico', { carroceria: 'sedan', comprimento: 4.4, largura: 1.74, altura: 1.48, entreEixos: 2.62 }],
  ['generico-suv', 'SUV genérico', { carroceria: 'suv', comprimento: 4.3, largura: 1.8, altura: 1.65, entreEixos: 2.64 }],
  ['generico-picape', 'Picape genérica', { carroceria: 'picape_dupla', comprimento: 5.0, largura: 1.84, altura: 1.75, entreEixos: 3.0, raioRoda: 0.36 }],
]

MODELOS.unshift(
  ...POPULARES.map(([id, marca, nome, g]): ModeloBase => ({
    ...GERADO, id, marca, nome: `${marca} ${nome}`, carroceria: NOME_CARROCERIA[g.carroceria], gerador: g,
  })),
  ...GENERICOS.map(([id, nome, g]): ModeloBase => ({ ...GERADO, id, nome, carroceria: NOME_CARROCERIA[g.carroceria], gerador: g })),
)
MODELOS[MODELOS.length - 1].nome = 'Carro-conceito (arquivo GLB de teste)'

/** Sugere o modelo 3D a partir da marca e do modelo digitados no cadastro. */
export function sugerirModelo(marca: string, modelo: string): string | undefined {
  const t = `${marca} ${modelo}`.toLowerCase().replace('vw', 'volkswagen')
  const achado = [...MODELOS].filter((m) => m.marca).sort((a, b) => b.nome.length - a.nome.length)
    .find((m) => t.includes(m.nome.toLowerCase().replace(`${m.marca!.toLowerCase()} `, '')) && t.includes(m.marca!.toLowerCase()))
  return achado?.id
}

export const modeloPorId = (id?: string) => MODELOS.find((m) => m.id === id) ?? MODELOS[0]
