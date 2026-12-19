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
  ['vw-gol', 'Volkswagen', 'Gol', { carroceria: 'hatch', comprimento: 3.89, largura: 1.66, altura: 1.46, entreEixos: 2.47 }],
  ['vw-polo', 'Volkswagen', 'Polo', { carroceria: 'hatch', comprimento: 4.07, largura: 1.75, altura: 1.47, entreEixos: 2.57 }],
  ['vw-virtus', 'Volkswagen', 'Virtus', { carroceria: 'sedan', comprimento: 4.48, largura: 1.75, altura: 1.48, entreEixos: 2.65 }],
  ['vw-tcross', 'Volkswagen', 'T-Cross', { carroceria: 'suv', comprimento: 4.2, largura: 1.76, altura: 1.57, entreEixos: 2.65 }],
  ['vw-saveiro', 'Volkswagen', 'Saveiro', { carroceria: 'picape_simples', comprimento: 4.49, largura: 1.71, altura: 1.5, entreEixos: 2.75, raioRoda: 0.31 }],
  ['renault-kwid', 'Renault', 'Kwid', { carroceria: 'hatch', comprimento: 3.68, largura: 1.58, altura: 1.47, entreEixos: 2.42, vaoLivre: 0.18 }],
  ['renault-sandero', 'Renault', 'Sandero', { carroceria: 'hatch', comprimento: 4.07, largura: 1.73, altura: 1.52, entreEixos: 2.59 }],
  ['renault-logan', 'Renault', 'Logan', { carroceria: 'sedan', comprimento: 4.36, largura: 1.73, altura: 1.52, entreEixos: 2.63 }],
  ['renault-duster', 'Renault', 'Duster', { carroceria: 'suv', comprimento: 4.38, largura: 1.83, altura: 1.69, entreEixos: 2.67 }],
  ['renault-oroch', 'Renault', 'Oroch', { carroceria: 'picape_dupla', comprimento: 4.7, largura: 1.82, altura: 1.69, entreEixos: 2.83 }],
  ['ford-ka', 'Ford', 'Ka', { carroceria: 'hatch', comprimento: 3.94, largura: 1.7, altura: 1.52, entreEixos: 2.49 }],
  ['ford-ka-sedan', 'Ford', 'Ka Sedan', { carroceria: 'sedan', comprimento: 4.27, largura: 1.7, altura: 1.52, entreEixos: 2.49 }],
  ['ford-ecosport', 'Ford', 'EcoSport', { carroceria: 'suv', comprimento: 4.25, largura: 1.77, altura: 1.69, entreEixos: 2.52 }],
  ['ford-ranger', 'Ford', 'Ranger', { carroceria: 'picape_dupla', comprimento: 5.36, largura: 1.86, altura: 1.82, entreEixos: 3.22, raioRoda: 0.38, vaoLivre: 0.23 }],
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
