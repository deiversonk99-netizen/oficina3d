// Registro dos modelos-base 3D. Cada modelo traz o mapa "objeto do GLB -> peça".
// Atribuições possíveis:
//   'pecaId'          a malha inteira é essa peça
//   'lado:base'       divide a malha por lado (base_esq / base_dir), ex.: 'lado:farol'
//   'auto'            divide a malha por região (frente, topo, laterais, traseira)
//   'ignorar'         a malha aparece mas não é clicável (interior, motor, chassi)
export type Atribuicao = string

export type ModeloBase = {
  id: string
  nome: string
  carroceria: string
  url: string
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

export const modeloPorId = (id?: string) => MODELOS.find((m) => m.id === id) ?? MODELOS[0]
