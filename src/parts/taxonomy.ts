// Dicionário de peças (taxonomia). O mesmo ID liga o modelo 3D, o catálogo e o orçamento.
export type Peca = { id: string; nome: string; grupo: string }

const lados = (base: string, nome: string, grupo: string): Peca[] => [
  { id: `${base}_esq`, nome: `${nome} esquerdo`, grupo },
  { id: `${base}_dir`, nome: `${nome} direito`, grupo },
]
const ladosF = (base: string, nome: string, grupo: string): Peca[] => [
  { id: `${base}_esq`, nome: `${nome} esquerda`, grupo },
  { id: `${base}_dir`, nome: `${nome} direita`, grupo },
]

export const PECAS: Peca[] = [
  { id: 'para_choque_dianteiro', nome: 'Para-choque dianteiro', grupo: 'Frente' },
  { id: 'grade_dianteira', nome: 'Grade dianteira', grupo: 'Frente' },
  { id: 'capo', nome: 'Capô', grupo: 'Frente' },
  ...lados('farol', 'Farol', 'Frente'),
  { id: 'para_brisa', nome: 'Para-brisa', grupo: 'Vidros' },
  { id: 'limpador_para_brisa', nome: 'Limpador do para-brisa', grupo: 'Vidros' },
  ...lados('para_lama_dianteiro', 'Para-lama dianteiro', 'Laterais'),
  ...ladosF('porta_dianteira', 'Porta dianteira', 'Laterais'),
  ...ladosF('porta_traseira', 'Porta traseira', 'Laterais'),
  ...lados('retrovisor', 'Retrovisor', 'Laterais'),
  ...ladosF('macaneta', 'Maçaneta', 'Laterais'),
  ...lados('vidro_porta', 'Vidro da porta', 'Vidros'),
  ...lados('vidro_lateral_traseiro', 'Vidro lateral traseiro', 'Vidros'),
  ...ladosF('coluna', 'Coluna', 'Laterais'),
  ...ladosF('soleira', 'Soleira (caixa de ar)', 'Laterais'),
  ...ladosF('lateral_traseira', 'Lateral traseira', 'Laterais'),
  { id: 'teto', nome: 'Teto', grupo: 'Topo' },
  { id: 'vidro_traseiro', nome: 'Vidro traseiro', grupo: 'Vidros' },
  { id: 'tampa_traseira', nome: 'Tampa traseira', grupo: 'Traseira' },
  ...ladosF('lanterna', 'Lanterna', 'Traseira'),
  { id: 'para_choque_traseiro', nome: 'Para-choque traseiro', grupo: 'Traseira' },
  { id: 'placa', nome: 'Placa', grupo: 'Traseira' },
  { id: 'cacamba', nome: 'Caçamba', grupo: 'Traseira' },
  { id: 'tampa_cacamba', nome: 'Tampa da caçamba', grupo: 'Traseira' },
  ...ladosF('roda_dianteira', 'Roda dianteira', 'Rodas'),
  ...ladosF('roda_traseira', 'Roda traseira', 'Rodas'),
]

const porId = new Map(PECAS.map((p) => [p.id, p]))
export const nomePeca = (id?: string) => (id ? porId.get(id)?.nome ?? id : '')
export const existePeca = (id: string) => porId.has(id)
export const GRUPOS = [...new Set(PECAS.map((p) => p.grupo))]
