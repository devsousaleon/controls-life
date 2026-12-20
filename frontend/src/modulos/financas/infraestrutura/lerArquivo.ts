/** Leitura de arquivos no próprio navegador. Nada é enviado para fora do computador. */

/** Texto de CSV ou OFX. Tenta UTF-8 e, se não for, Windows-1252 (comum em arquivos de banco). */
export async function lerTexto(arquivo: File): Promise<string> {
  const bytes = await arquivo.arrayBuffer()
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export type ResultadoPdf =
  | { ok: true; linhas: string[] }
  | { ok: false; motivo: 'senha' | 'senha-incorreta' | 'invalido' }

interface TrechoDeTexto {
  str: string
  x: number
  y: number
  largura: number
  altura: number
}

/** Junta os trechos de texto que estão na mesma altura da página, da esquerda para a direita. */
function montarLinhas(trechos: TrechoDeTexto[]): string[] {
  const ordenados = [...trechos].sort((a, b) => b.y - a.y || a.x - b.x)
  const linhas: TrechoDeTexto[][] = []
  for (const trecho of ordenados) {
    const ultima = linhas.at(-1)
    const tolerancia = Math.max(2, (ultima?.[0]?.altura ?? 0) * 0.4)
    if (ultima && Math.abs(ultima[0]!.y - trecho.y) <= tolerancia) ultima.push(trecho)
    else linhas.push([trecho])
  }
  return linhas.map((linha) => {
    linha.sort((a, b) => a.x - b.x)
    let texto = ''
    let fim = -Infinity
    for (const t of linha) {
      if (texto && t.x - fim > 1) texto += ' '
      texto += t.str
      fim = t.x + t.largura
    }
    return texto.replace(/\s+/g, ' ').trim()
  })
}

/** Extrai as linhas de texto de um PDF. A biblioteca só é baixada quando alguém importa um PDF. */
export async function lerLinhasPdf(arquivo: File, senha?: string): Promise<ResultadoPdf> {
  const [pdfjs, { default: worker }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker

  const tarefa = pdfjs.getDocument({
    data: new Uint8Array(await arquivo.arrayBuffer()),
    ...(senha && { password: senha }),
  })
  try {
    const documento = await tarefa.promise
    const linhas: string[] = []
    for (let n = 1; n <= documento.numPages; n++) {
      const pagina = await documento.getPage(n)
      const { items } = await pagina.getTextContent()
      const trechos = items.flatMap((item) =>
        'str' in item && item.str.trim()
          ? [{
              str: item.str,
              x: item.transform[4] as number,
              y: item.transform[5] as number,
              largura: item.width,
              altura: item.height,
            }]
          : [],
      )
      linhas.push(...montarLinhas(trechos).filter(Boolean))
    }
    return { ok: true, linhas }
  } catch (erro) {
    if (erro instanceof pdfjs.PasswordException) {
      return { ok: false, motivo: erro.code === pdfjs.PasswordResponses.INCORRECT_PASSWORD ? 'senha-incorreta' : 'senha' }
    }
    return { ok: false, motivo: 'invalido' }
  } finally {
    void tarefa.destroy()
  }
}
