import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { LocalRepository } from './localRepository'
import type { Repository } from './repository'

// Troque aqui por `new SupabaseRepository(...)` quando o banco existir.
export const repo: Repository = new LocalRepository()

// Versão global: toda gravação incrementa e as telas recarregam o que leem.
let versao = 0
const ouvintes = new Set<() => void>()
const assinar = (f: () => void) => (ouvintes.add(f), () => ouvintes.delete(f))
export function avisarMudanca() {
  versao++
  ouvintes.forEach((f) => f())
}

/** Executa uma gravação e avisa as telas. */
export async function gravar<T>(fn: (r: Repository) => Promise<T>): Promise<T> {
  const out = await fn(repo)
  avisarMudanca()
  return out
}

/** Lê dados da camada e recarrega quando algo é gravado. */
export function useDados<T>(fn: (r: Repository) => Promise<T>, deps: unknown[] = []): T | undefined {
  const v = useSyncExternalStore(assinar, () => versao)
  const [dado, setDado] = useState<T>()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ler = useCallback(fn, deps)
  useEffect(() => {
    let vivo = true
    ler(repo).then((d) => vivo && setDado(d))
    return () => {
      vivo = false
    }
  }, [ler, v])
  return dado
}

export const novoId = (prefixo: string) => `${prefixo}-${crypto.randomUUID().slice(0, 8)}`
