import type { Repository } from './repository'
import type { Cliente, ID, Inspecao, ItemCatalogo, Orcamento, Veiculo } from './types'
import type { Atribuicao } from '../viewer/models'
import { catalogoExemplo, clientesExemplo, inspecoesExemplo, orcamentosExemplo, veiculosExemplo } from './seed'

const PREFIXO = 'oficina3d:v2:'

type Tabelas = {
  clientes: Cliente[]
  veiculos: Veiculo[]
  inspecoes: Inspecao[]
  catalogo: ItemCatalogo[]
  orcamentos: Orcamento[]
  mapas: Record<string, Record<string, Atribuicao>>
}

const exemplo = (): Tabelas => structuredClone({
  clientes: clientesExemplo,
  veiculos: veiculosExemplo,
  inspecoes: inspecoesExemplo,
  catalogo: catalogoExemplo,
  orcamentos: orcamentosExemplo,
  mapas: {},
})

export class ErroArmazenamento extends Error {}

/** Implementação local: tudo no localStorage do navegador. */
export class LocalRepository implements Repository {
  private ler<K extends keyof Tabelas>(k: K): Tabelas[K] {
    const raw = localStorage.getItem(PREFIXO + k)
    if (raw) {
      try {
        return JSON.parse(raw)
      } catch {
        /* dado corrompido: volta ao exemplo */
      }
    }
    const valor = exemplo()[k]
    this.gravar(k, valor)
    return valor
  }

  private gravar<K extends keyof Tabelas>(k: K, v: Tabelas[K]) {
    try {
      localStorage.setItem(PREFIXO + k, JSON.stringify(v))
    } catch {
      throw new ErroArmazenamento('O armazenamento local do navegador está cheio. Remova fotos ou restaure os dados de exemplo em Configurações.')
    }
  }

  private upsert<K extends 'clientes' | 'veiculos' | 'inspecoes' | 'catalogo' | 'orcamentos'>(k: K, item: Tabelas[K][number]) {
    const lista = this.ler(k) as { id: ID }[]
    const i = lista.findIndex((x) => x.id === item.id)
    if (i >= 0) lista[i] = item
    else lista.push(item)
    this.gravar(k, lista as Tabelas[K])
    return item
  }

  private remover(k: 'veiculos' | 'catalogo', id: ID) {
    this.gravar(k, (this.ler(k) as { id: ID }[]).filter((x) => x.id !== id) as never)
  }

  async listarClientes() { return this.ler('clientes') }
  async salvarCliente(c: Cliente) { return this.upsert('clientes', c) }

  async listarVeiculos() { return this.ler('veiculos') }
  async obterVeiculo(id: ID) { return this.ler('veiculos').find((v) => v.id === id) }
  async salvarVeiculo(v: Veiculo) { return this.upsert('veiculos', v) }
  async excluirVeiculo(id: ID) { this.remover('veiculos', id) }

  async listarInspecoes(veiculoId?: ID) {
    const l = this.ler('inspecoes')
    return (veiculoId ? l.filter((i) => i.veiculoId === veiculoId) : l).sort((a, b) => b.data.localeCompare(a.data))
  }
  async obterInspecao(id: ID) { return this.ler('inspecoes').find((i) => i.id === id) }
  async salvarInspecao(i: Inspecao) { return this.upsert('inspecoes', i) }

  async listarCatalogo() { return this.ler('catalogo') }
  async salvarItemCatalogo(i: ItemCatalogo) { return this.upsert('catalogo', i) }
  async excluirItemCatalogo(id: ID) { this.remover('catalogo', id) }

  async listarOrcamentos() { return this.ler('orcamentos').sort((a, b) => b.data.localeCompare(a.data)) }
  async obterOrcamento(id: ID) { return this.ler('orcamentos').find((o) => o.id === id) }
  async salvarOrcamento(o: Orcamento) { return this.upsert('orcamentos', o) }
  async proximoNumeroOrcamento() { return Math.max(1000, ...this.ler('orcamentos').map((o) => o.numero)) + 1 }

  async obterMapaModelo(modeloId: string) { return this.ler('mapas')[modeloId] ?? {} }
  async salvarMapaModelo(modeloId: string, mapa: Record<string, Atribuicao>) {
    const m = this.ler('mapas')
    m[modeloId] = mapa
    this.gravar('mapas', m)
  }

  async restaurarDadosExemplo() {
    const e = exemplo()
    for (const k of Object.keys(e) as (keyof Tabelas)[]) this.gravar(k, e[k] as never)
  }
}
