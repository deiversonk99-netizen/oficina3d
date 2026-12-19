import type { Cliente, ID, Inspecao, ItemCatalogo, Orcamento, Veiculo } from './types'
import type { Atribuicao } from '../viewer/models'

/**
 * Camada de dados. As telas só falam com esta interface.
 * Hoje a implementação é local (localStorage); depois basta criar uma
 * SupabaseRepository com os mesmos métodos e trocar em src/data/index.ts.
 */
export interface Repository {
  listarClientes(): Promise<Cliente[]>
  salvarCliente(c: Cliente): Promise<Cliente>

  listarVeiculos(): Promise<Veiculo[]>
  obterVeiculo(id: ID): Promise<Veiculo | undefined>
  salvarVeiculo(v: Veiculo): Promise<Veiculo>
  excluirVeiculo(id: ID): Promise<void>

  listarInspecoes(veiculoId?: ID): Promise<Inspecao[]>
  obterInspecao(id: ID): Promise<Inspecao | undefined>
  salvarInspecao(i: Inspecao): Promise<Inspecao>

  listarCatalogo(): Promise<ItemCatalogo[]>
  salvarItemCatalogo(i: ItemCatalogo): Promise<ItemCatalogo>
  excluirItemCatalogo(id: ID): Promise<void>

  listarOrcamentos(): Promise<Orcamento[]>
  obterOrcamento(id: ID): Promise<Orcamento | undefined>
  salvarOrcamento(o: Orcamento): Promise<Orcamento>
  proximoNumeroOrcamento(): Promise<number>

  /** Ajustes do mapeador de peças por modelo 3D (objeto do GLB -> peça). */
  obterMapaModelo(modeloId: string): Promise<Record<string, Atribuicao>>
  salvarMapaModelo(modeloId: string, mapa: Record<string, Atribuicao>): Promise<void>

  restaurarDadosExemplo(): Promise<void>
}
