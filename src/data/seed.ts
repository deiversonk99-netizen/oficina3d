import type { Cliente, Inspecao, ItemCatalogo, Orcamento, Veiculo } from './types'

const d = (iso: string) => new Date(iso).toISOString()

export const clientesExemplo: Cliente[] = [
  { id: 'cli-1', nome: 'Mariana Souza', telefone: '(11) 98765-4321', email: 'mariana@exemplo.com', criadoEm: d('2026-06-02T10:00:00') },
  { id: 'cli-2', nome: 'Carlos Pereira', telefone: '(11) 97654-1122', criadoEm: d('2026-08-14T09:30:00') },
  { id: 'cli-3', nome: 'Juliana Lima', telefone: '(21) 99812-3344', email: 'juliana@exemplo.com', criadoEm: d('2026-10-03T15:20:00') },
  { id: 'cli-4', nome: 'Roberto Alves', telefone: '(31) 98111-2233', criadoEm: d('2026-11-21T11:00:00') },
]

export const veiculosExemplo: Veiculo[] = [
  { id: 'vei-1', clienteId: 'cli-1', placa: 'BRA2E19', marca: 'Volkswagen', modelo: 'Polo Highline', ano: 2021, cor: '#b3121e', corNome: 'Vermelho', km: 48210, modeloBase: 'vw-polo', status: 'em_servico', criadoEm: d('2026-06-02T10:05:00') },
  { id: 'vei-2', clienteId: 'cli-2', placa: 'QWE4F56', marca: 'Renault', modelo: 'Kwid Zen', ano: 2019, cor: '#d9dde2', corNome: 'Prata', km: 87340, modeloBase: 'renault-kwid', status: 'aguardando', criadoEm: d('2026-08-14T09:40:00') },
  { id: 'vei-3', clienteId: 'cli-3', placa: 'RTY7G89', marca: 'Ford', modelo: 'Ka Sedan SE', ano: 2020, cor: '#1f3a68', corNome: 'Azul', km: 61200, modeloBase: 'ford-ka-sedan', status: 'pronto', criadoEm: d('2026-10-03T15:30:00') },
  { id: 'vei-4', clienteId: 'cli-4', placa: 'MNB1C23', marca: 'Volkswagen', modelo: 'Gol 1.0', ano: 2016, cor: '#f2f2f0', corNome: 'Branco', km: 132900, modeloBase: 'vw-gol', status: 'em_inspecao', criadoEm: d('2026-11-21T11:10:00') },
  { id: 'vei-5', clienteId: 'cli-2', placa: 'FRD3R45', marca: 'Ford', modelo: 'Ranger XLS', ano: 2022, cor: '#141518', corNome: 'Preto', km: 54300, modeloBase: 'ford-ranger', status: 'aguardando', criadoEm: d('2026-12-01T08:30:00') },
  { id: 'vei-6', clienteId: 'cli-3', placa: 'TCR8S12', marca: 'Volkswagen', modelo: 'T-Cross Comfortline', ano: 2023, cor: '#6b7078', corNome: 'Cinza', km: 22100, modeloBase: 'vw-tcross', status: 'aguardando', criadoEm: d('2026-12-12T10:00:00') },
  { id: 'vei-7', clienteId: 'cli-4', placa: 'DST5T67', marca: 'Renault', modelo: 'Duster Intense', ano: 2021, cor: '#2f5d3a', corNome: 'Verde', km: 70450, modeloBase: 'renault-duster', status: 'entregue', criadoEm: d('2026-09-18T16:00:00') },
]

const s = (id: string, nome: string, categoria: ItemCatalogo['categoria'], preco: number, maoDeObra: number, tempoHoras: number, pecas: string[], tipo: ItemCatalogo['tipo'] = 'servico'): ItemCatalogo =>
  ({ id, tipo, nome, categoria, preco, maoDeObra, tempoHoras, pecas, ativo: true })

const ambos = (base: string) => [`${base}_esq`, `${base}_dir`]

export const catalogoExemplo: ItemCatalogo[] = [
  s('srv-1', 'Reparo de para-choque (plástico)', 'Funilaria', 60, 280, 3, ['para_choque_dianteiro', 'para_choque_traseiro']),
  s('srv-2', 'Troca de para-choque', 'Funilaria', 0, 180, 2, ['para_choque_dianteiro', 'para_choque_traseiro']),
  s('srv-3', 'Desamassar porta (martelinho de ouro)', 'Funilaria', 0, 350, 2.5, [...ambos('porta_dianteira'), ...ambos('porta_traseira')]),
  s('srv-4', 'Funilaria de para-lama', 'Funilaria', 40, 420, 4, [...ambos('para_lama_dianteiro'), ...ambos('lateral_traseira')]),
  s('srv-5', 'Desamassar capô', 'Funilaria', 0, 380, 3, ['capo']),
  s('srv-6', 'Reparo de soleira', 'Funilaria', 50, 450, 5, ambos('soleira')),
  s('srv-7', 'Pintura de peça (por peça)', 'Pintura', 220, 380, 6, []),
  s('srv-8', 'Polimento e espelhamento', 'Pintura', 60, 180, 2, []),
  s('srv-9', 'Retoque de risco', 'Pintura', 30, 120, 1, []),
  s('srv-10', 'Troca de grade dianteira', 'Funilaria', 0, 150, 1, ['grade_dianteira']),
  s('srv-11', 'Troca de para-brisa', 'Vidros', 0, 180, 1.5, ['para_brisa']),
  s('srv-12', 'Reparo de trinca no para-brisa', 'Vidros', 20, 140, 0.5, ['para_brisa']),
  s('srv-13', 'Troca de vidro da porta', 'Vidros', 0, 120, 1, [...ambos('vidro_porta'), ...ambos('vidro_lateral_traseiro')]),
  s('srv-14', 'Troca de farol', 'Elétrica', 0, 90, 0.8, ambos('farol')),
  s('srv-15', 'Troca de lanterna', 'Elétrica', 0, 70, 0.5, ambos('lanterna')),
  s('srv-16', 'Troca de retrovisor', 'Funilaria', 0, 80, 0.7, ambos('retrovisor')),
  s('srv-17', 'Alinhamento e balanceamento', 'Rodas e pneus', 0, 160, 1, [...ambos('roda_dianteira'), ...ambos('roda_traseira')]),
  s('srv-18', 'Reparo de roda (desempeno)', 'Rodas e pneus', 0, 220, 1.5, [...ambos('roda_dianteira'), ...ambos('roda_traseira')]),
  s('srv-19', 'Funilaria de teto', 'Funilaria', 40, 520, 5, ['teto']),
  s('srv-20', 'Desamassar tampa traseira', 'Funilaria', 0, 360, 3, ['tampa_traseira']),
  s('pec-1', 'Grade dianteira (paralela)', 'Funilaria', 660, 0, 0, ['grade_dianteira'], 'peca'),
  s('pec-2', 'Para-choque dianteiro (paralelo)', 'Funilaria', 890, 0, 0, ['para_choque_dianteiro'], 'peca'),
  s('pec-3', 'Para-choque traseiro (paralelo)', 'Funilaria', 820, 0, 0, ['para_choque_traseiro'], 'peca'),
  s('pec-4', 'Farol (unidade)', 'Elétrica', 740, 0, 0, ambos('farol'), 'peca'),
  s('pec-5', 'Lanterna (unidade)', 'Elétrica', 410, 0, 0, ambos('lanterna'), 'peca'),
  s('pec-6', 'Para-brisa', 'Vidros', 950, 0, 0, ['para_brisa'], 'peca'),
  s('pec-7', 'Retrovisor elétrico', 'Funilaria', 480, 0, 0, ambos('retrovisor'), 'peca'),
  s('pec-8', 'Vidro da porta', 'Vidros', 320, 0, 0, ambos('vidro_porta'), 'peca'),
  s('pec-9', 'Roda de liga leve aro 15', 'Rodas e pneus', 690, 0, 0, [...ambos('roda_dianteira'), ...ambos('roda_traseira')], 'peca'),
  s('srv-20b', 'Revisão de freios', 'Mecânica', 120, 200, 2, [...ambos('roda_dianteira'), ...ambos('roda_traseira')]),
]

export const inspecoesExemplo: Inspecao[] = [
  {
    id: 'ins-1', veiculoId: 'vei-1', data: d('2026-12-16T09:20:00'), km: 48210, status: 'concluida', observacoes: 'Batida leve na frente, lado esquerdo.',
    avarias: [
      { id: 'ava-1', pecaId: 'para_choque_dianteiro', pecaNome: 'Para-choque dianteiro', tipo: 'Trinca', gravidade: 'moderada', descricao: 'Trinca de 10 cm no canto esquerdo.', fotos: [], servicosIds: ['srv-1', 'srv-7'], criadoEm: d('2026-12-16T09:25:00') },
      { id: 'ava-2', pecaId: 'farol_esq', pecaNome: 'Farol esquerdo', tipo: 'Quebrado', gravidade: 'grave', descricao: 'Lente quebrada, precisa trocar.', fotos: [], servicosIds: ['srv-14', 'pec-4'], criadoEm: d('2026-12-16T09:27:00') },
      { id: 'ava-3', pecaId: 'capo', pecaNome: 'Capô', tipo: 'Risco', gravidade: 'leve', descricao: 'Riscos superficiais.', fotos: [], servicosIds: ['srv-9'], criadoEm: d('2026-12-16T09:30:00') },
    ],
  },
  {
    id: 'ins-2', veiculoId: 'vei-3', data: d('2026-12-10T14:00:00'), km: 15180, status: 'concluida', observacoes: '',
    avarias: [
      { id: 'ava-4', pecaId: 'porta_dianteira_dir', pecaNome: 'Porta dianteira direita', tipo: 'Amassado', gravidade: 'moderada', descricao: 'Amassado de estacionamento.', fotos: [], servicosIds: ['srv-3'], criadoEm: d('2026-12-10T14:10:00') },
    ],
  },
]

const it = (id: string, descricao: string, valorUnit: number, tipo: 'servico' | 'peca' = 'servico', pecaId?: string, qtd = 1) =>
  ({ id, descricao, valorUnit, tipo, pecaId, qtd })

export const orcamentosExemplo: Orcamento[] = [
  { id: 'orc-1', numero: 1001, veiculoId: 'vei-1', inspecaoId: 'ins-1', data: d('2026-12-16T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 4, vistas: [], observacoes: '', enviadoEm: d('2026-12-16T10:30:00'), respondidoEm: d('2026-12-16T15:00:00'),
    itens: [it('i1', 'Reparo de para-choque (plástico) — Para-choque dianteiro', 340, 'servico', 'para_choque_dianteiro'), it('i2', 'Pintura de peça — Para-choque dianteiro', 600, 'servico', 'para_choque_dianteiro'), it('i3', 'Farol (unidade) — Farol esquerdo', 740, 'peca', 'farol_esq'), it('i4', 'Troca de farol — Farol esquerdo', 90, 'servico', 'farol_esq'), it('i5', 'Retoque de risco — Capô', 150, 'servico', 'capo')] },
  { id: 'orc-2', numero: 1002, veiculoId: 'vei-3', inspecaoId: 'ins-2', data: d('2026-12-10T15:00:00'), status: 'aguardando', desconto: 50, prazoDias: 2, vistas: [], observacoes: '', enviadoEm: d('2026-12-10T15:20:00'),
    itens: [it('i1', 'Desamassar porta (martelinho de ouro) — Porta dianteira direita', 350, 'servico', 'porta_dianteira_dir')] },
  { id: 'orc-3', numero: 1003, veiculoId: 'vei-4', data: d('2026-12-18T11:00:00'), status: 'em_elaboracao', desconto: 0, prazoDias: 3, vistas: [], observacoes: '',
    itens: [it('i1', 'Alinhamento e balanceamento', 160)] },
  { id: 'orc-0a', numero: 995, veiculoId: 'vei-2', data: d('2026-07-12T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Funilaria de para-lama', 2850)] },
  { id: 'orc-0b', numero: 996, veiculoId: 'vei-1', data: d('2026-08-20T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Pintura completa da lateral', 4120)] },
  { id: 'orc-0c', numero: 997, veiculoId: 'vei-2', data: d('2026-09-08T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Troca de para-brisa e borracha', 1130), it('i2', 'Revisão de freios', 2380)] },
  { id: 'orc-0d', numero: 998, veiculoId: 'vei-3', data: d('2026-10-15T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Funilaria e pintura de porta', 5260)] },
  { id: 'orc-0e', numero: 999, veiculoId: 'vei-4', data: d('2026-11-09T10:00:00'), status: 'aprovado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Reparo de para-choque e pintura', 3890)] },
  { id: 'orc-0f', numero: 1000, veiculoId: 'vei-2', data: d('2026-11-25T10:00:00'), status: 'recusado', desconto: 0, prazoDias: 3, vistas: [], observacoes: '', itens: [it('i1', 'Polimento completo', 900)] },
]
