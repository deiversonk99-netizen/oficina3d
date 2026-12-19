// Tipos do domínio. Espelham as tabelas que vão para o Supabase no futuro.
export type ID = string

export type Cliente = { id: ID; nome: string; telefone: string; email?: string; criadoEm: string }

export type StatusPatio = 'aguardando' | 'em_inspecao' | 'em_servico' | 'pronto' | 'entregue'

export type Veiculo = {
  id: ID
  clienteId: ID
  placa: string
  marca: string
  modelo: string
  ano: number
  cor: string // hex usado no 3D
  corNome: string
  km: number
  modeloBase: string // id do modelo 3D (carroceria)
  status: StatusPatio
  criadoEm: string
}

export type Gravidade = 'leve' | 'moderada' | 'grave'

export type Avaria = {
  id: ID
  pecaId: string
  pecaNome: string // nome confirmado ou ajustado pelo usuário
  tipo: string
  gravidade: Gravidade
  descricao: string
  fotos: string[] // data URL (local); no Supabase vira caminho no Storage
  servicosIds: ID[]
  ponto?: [number, number, number]
  criadoEm: string
}

export type Inspecao = {
  id: ID
  veiculoId: ID
  data: string
  km: number
  status: 'aberta' | 'concluida'
  avarias: Avaria[]
  observacoes: string
}

export type Categoria = 'Funilaria' | 'Pintura' | 'Mecânica' | 'Vidros' | 'Elétrica' | 'Rodas e pneus'

export type ItemCatalogo = {
  id: ID
  tipo: 'servico' | 'peca'
  nome: string
  categoria: Categoria
  preco: number // material / peça
  maoDeObra: number
  tempoHoras: number
  pecas: string[] // ids da taxonomia onde se aplica (vazio = qualquer peça)
  codigo?: string
  ativo: boolean
}

export type StatusOrcamento = 'em_elaboracao' | 'aguardando' | 'aprovado' | 'recusado'

export type ItemOrcamento = {
  id: ID
  itemCatalogoId?: ID
  avariaId?: ID
  tipo: 'servico' | 'peca'
  descricao: string
  pecaId?: string
  qtd: number
  valorUnit: number
}

export type Orcamento = {
  id: ID
  numero: number
  veiculoId: ID
  inspecaoId?: ID
  data: string
  status: StatusOrcamento
  itens: ItemOrcamento[]
  desconto: number
  prazoDias: number
  vistas: string[]
  observacoes: string
  enviadoEm?: string
  respondidoEm?: string
}

export const GRAVIDADES: { id: Gravidade; nome: string; cor: string }[] = [
  { id: 'leve', nome: 'Leve', cor: '#f5c518' },
  { id: 'moderada', nome: 'Moderada', cor: '#f97316' },
  { id: 'grave', nome: 'Grave', cor: '#e11d48' },
]
export const corGravidade = (g: Gravidade) => GRAVIDADES.find((x) => x.id === g)!.cor
export const nomeGravidade = (g: Gravidade) => GRAVIDADES.find((x) => x.id === g)!.nome

export const TIPOS_AVARIA = ['Amassado', 'Risco', 'Trinca', 'Quebrado', 'Pintura descascada', 'Ferrugem', 'Desalinhado', 'Faltando', 'Outro']
export const CATEGORIAS: Categoria[] = ['Funilaria', 'Pintura', 'Mecânica', 'Vidros', 'Elétrica', 'Rodas e pneus']

export const STATUS_PATIO: Record<StatusPatio, string> = {
  aguardando: 'Aguardando',
  em_inspecao: 'Em inspeção',
  em_servico: 'Em serviço',
  pronto: 'Pronto',
  entregue: 'Entregue',
}
export const STATUS_ORCAMENTO: Record<StatusOrcamento, string> = {
  em_elaboracao: 'Em elaboração',
  aguardando: 'Aguardando aprovação',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
}

export const totalOrcamento = (o: Pick<Orcamento, 'itens' | 'desconto'>) =>
  Math.max(0, o.itens.reduce((s, i) => s + i.qtd * i.valorUnit, 0) - (o.desconto || 0))
