/**
 * Guarda a referência à pasta escolhida, para não pedir de novo a cada visita.
 * Só o IndexedDB consegue guardar essa referência; os dados em si ficam na pasta.
 */
const BANCO = 'controls-life'
const TABELA = 'configuracao'

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(TABELA)
    pedido.onsuccess = () => resolver(pedido.result)
    pedido.onerror = () => rejeitar(pedido.error)
  })
}

async function executar<T>(modo: IDBTransactionMode, acao: (t: IDBObjectStore) => IDBRequest<T>) {
  const banco = await abrir()
  try {
    return await new Promise<T>((resolver, rejeitar) => {
      const pedido = acao(banco.transaction(TABELA, modo).objectStore(TABELA))
      pedido.onsuccess = () => resolver(pedido.result)
      pedido.onerror = () => rejeitar(pedido.error)
    })
  } finally {
    banco.close()
  }
}

export const lerConfiguracao = <T>(chave: string) =>
  executar<T | undefined>('readonly', (t) => t.get(chave))

export const gravarConfiguracao = (chave: string, valor: unknown) =>
  executar('readwrite', (t) => t.put(valor, chave)).then(() => undefined)
