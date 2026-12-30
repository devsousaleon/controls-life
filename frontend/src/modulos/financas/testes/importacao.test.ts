import { describe, expect, it } from 'vitest'
import { categoriaDoGasto, montarItens } from '../dominio/importacao/classificar'
import { lerCsv, separarCsv } from '../dominio/importacao/csv'
import { lerData, lerNumero } from '../dominio/importacao/numeros'
import { lerOfx } from '../dominio/importacao/ofx'
import { lerPdfNubank } from '../dominio/importacao/pdfNubank'
import { importar } from '../dominio/livro'
import { DADOS_INICIAIS } from '../dominio/tipos'
import { validarDados } from '../validacao/validarDados'

const HOJE = '2026-12-19'

describe('números e datas', () => {
  it('lê valores com sinal nos formatos dos bancos', () => {
    const casos = {
      '-40.00': -4000, '1234.5': 123450, '-1.234,56': -123456, 'R$ 40,00': 4000,
      '−R$ 1.000,00': -100000, '1.200': 120000, '1,234.56': 123456, '0.99': 99,
    }
    for (const [texto, centavos] of Object.entries(casos)) expect(lerNumero(texto), texto).toBe(centavos)
    for (const texto of ['', 'abc', '1,234', '12.345.6']) expect(lerNumero(texto), texto).toBeNull()
  })
  it('lê datas brasileiras, ISO e OFX', () => {
    expect(lerData('05/12/2026')).toBe('2026-12-05')
    expect(lerData('2026-12-05')).toBe('2026-12-05')
    expect(lerData('20261205000000[-3:BRT]')).toBe('2026-12-05')
    expect(lerData('31/02/2026')).toBeNull()
  })
})

describe('CSV', () => {
  it('respeita aspas e separador', () => {
    expect(separarCsv('a;b\r\n"x;1";"di""z"\n')).toEqual([['a', 'b'], ['x;1', 'di"z']])
  })

  it('lê o extrato da conta do Nubank', () => {
    const csv = [
      'Data,Valor,Identificador,Descrição',
      '01/12/2026,2500.00,aaa-1,Transferência recebida pelo Pix - EMPRESA LTDA - 12.345.678/0001-90 - ITAÚ',
      '02/12/2026,-40.00,aaa-2,"Transferência enviada pelo Pix - FULANO DE TAL - •••.123.456-•• - NU PAGAMENTOS"',
      '03/12/2026,-80.50,aaa-3,Compra no débito - SUPERMERCADO BOM PRECO',
    ].join('\n')
    const leitura = lerCsv(csv)!
    expect(leitura.origem).toBe('conta')
    expect(leitura.movimentos.map((m) => [m.data, m.valor, m.idExterno])).toEqual([
      ['2026-12-01', 250000, 'aaa-1'], ['2026-12-02', -4000, 'aaa-2'], ['2026-12-03', -8050, 'aaa-3'],
    ])
  })

  it('lê a fatura do cartão do Nubank, em que compra é positiva', () => {
    const leitura = lerCsv('date,title,amount\n2026-11-20,Uber *Trip,23.45\n2026-11-25,Pagamento recebido,-500.00\n')!
    expect(leitura.origem).toBe('cartao')
    expect(leitura.movimentos.map((m) => m.valor)).toEqual([-2345, 50000])
  })

  it('recusa CSV sem as colunas necessárias', () => {
    expect(lerCsv('nome,idade\nana,30')).toBeNull()
  })
})

describe('OFX', () => {
  const ofx = (corpo: string) => `OFXHEADER:100\nDATA:OFXSGML\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS>${corpo}</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`

  it('lê transações com e sem tags de fechamento', () => {
    const leitura = lerOfx(ofx(`
      <BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261202000000[-3:BRT]<TRNAMT>-40.00<FITID>id-1<MEMO>Transferência enviada pelo Pix - FULANO &amp; CIA
      </STMTTRN>
      <STMTTRN><TRNTYPE>CREDIT</TRNTYPE><DTPOSTED>20261201</DTPOSTED><TRNAMT>2500.00</TRNAMT><FITID>id-2</FITID><MEMO>Salário</MEMO></STMTTRN>
      </BANKTRANLIST>`))!
    expect(leitura.origem).toBe('conta')
    expect(leitura.movimentos).toEqual([
      { data: '2026-12-02', descricao: 'Transferência enviada pelo Pix - FULANO & CIA', valor: -4000, origem: 'conta', idExterno: 'id-1' },
      { data: '2026-12-01', descricao: 'Salário', valor: 250000, origem: 'conta', idExterno: 'id-2' },
    ])
  })

  it('traz o saldo que o banco informa, só na conta', () => {
    const saldo = '<LEDGERBAL><BALAMT>-12.50</BALAMT><DTASOF>20261202000000[-3:BRT]</DTASOF></LEDGERBAL>'
    expect(lerOfx(ofx(saldo))!.saldo).toEqual({ valor: -1250, data: '2026-12-02' })
    expect(lerOfx(ofx(''))!.saldo).toBeUndefined()
    expect(lerOfx(`<OFX><CCSTMTRS>${saldo}</CCSTMTRS></OFX>`)!.saldo).toBeUndefined()
  })

  it('reconhece OFX de cartão', () => {
    expect(lerOfx('<OFX><CREDITCARDMSGSRSV1><CCSTMTRS></CCSTMTRS></CREDITCARDMSGSRSV1></OFX>')!.origem).toBe('cartao')
  })
})

describe('PDF do Nubank', () => {
  it('lê a fatura e dá ano às datas, inclusive na virada do ano', () => {
    const leitura = lerPdfNubank([
      'Olá, Fulano. Esta é a sua fatura de janeiro',
      'Data de vencimento: 13 JAN 2027',
      'TRANSAÇÕES DE 06 DEZ A 06 JAN',
      '28 DEZ •••• 1234 Ifood *Ifood R$ 32,00',
      '02 JAN Netflix.com 55,90',
      '03 JAN Pagamento em 03 JAN −R$ 1.000,00',
      '10 OUT Loja X - Parcela 3/10 R$ 45,90',
      'Total a pagar R$ 133,80',
    ], HOJE)!
    expect(leitura.origem).toBe('cartao')
    expect(leitura.movimentos.map((m) => [m.data, m.descricao, m.valor])).toEqual([
      ['2026-12-28', 'Ifood *Ifood', -3200],
      ['2027-01-02', 'Netflix.com', -5590],
      ['2027-01-03', 'Pagamento em 03 JAN', 100000],
      ['2026-12-06', 'Loja X - Parcela 3/10', -4590],
    ])
  })

  it('lê o extrato, com valor na mesma linha ou na linha seguinte', () => {
    const leitura = lerPdfNubank([
      'Fulano de Tal CPF •••.123.456-•• Agência 0001 Conta 1234567-8',
      '01 DEZ 2026 Total de entradas + 2.500,00',
      'Transferência recebida pelo Pix EMPRESA LTDA - 12.345.678/0001-90 2.500,00',
      'Total de saídas - 120,50',
      'Transferência enviada pelo Pix 40,00',
      'FULANO DE TAL - •••.123.456-•• - NU PAGAMENTOS',
      'Agência: 1 Conta: 1234-5',
      'Compra no débito',
      'SUPERMERCADO BOM PRECO',
      '80,50',
      'Saldo do dia 10.000,00',
      'Tem alguma dúvida? Mande uma mensagem para nosso time de atendimento',
      '1 de 3',
      '02 DEZ 2026 Total de saídas - 300,00',
      'Aplicação RDB 300,00',
    ], HOJE)!
    expect(leitura.origem).toBe('conta')
    expect(leitura.movimentos.map((m) => [m.data, m.descricao, m.valor])).toEqual([
      ['2026-12-01', 'Transferência recebida pelo Pix EMPRESA LTDA - 12.345.678/0001-90', 250000],
      ['2026-12-01', 'Transferência enviada pelo Pix - FULANO DE TAL - •••.123.456-•• - NU PAGAMENTOS - Agência: 1 Conta: 1234-5', -4000],
      ['2026-12-01', 'Compra no débito - SUPERMERCADO BOM PRECO', -8050],
      ['2026-12-02', 'Aplicação RDB', -30000],
    ])
  })

  it('extrato real: ignora cabeçalho e rodapé de página e reconhece transferências entre contas suas', () => {
    const cabecalho = [
      'Fulano de Tal',
      'CPF •••.123.456-•• Agência 0001 Conta',
      '12345678-9',
      '01 DE JANEIRO DE 2024 a 31 DE JANEIRO DE 2024 VALORES EM R$',
    ]
    const leitura = lerPdfNubank([
      ...cabecalho,
      'Saldo inicial 13,06',
      'Total de entradas +55,00',
      'Movimentações',
      '04 JAN 2024 Total de entradas + 20,00',
      'Transferência Recebida FULANO DE TAL - •••. - 123.456-•• - CAIXA ECONOMICA FEDERAL (0104) 20,00',
      'Agência: 113 Conta: 745045442-5',
      'Ouvidoria: Se você não ficou satisfeito com a solução do nosso time de atendimento ligue para 0800 887 0463',
      'Extrato gerado dia 11 de julho de 2024 às 11:07 1 de 2',
      ...cabecalho,
      '11 JAN 2024 Total de saídas - 10,50',
      'Transferência enviada pelo Pix AVENIDA LANCHES - 25.134.508/0001-03 - ITAÚ 10,50',
      'UNIBANCO S.A. Agência: 690 Conta: 98917-3',
      'O saldo líquido corresponde ao total de depósitos e rendimentos em conta.',
      'Nu Financeira S.A. - Sociedade de Credito, Financiamento e Nu Pagamentos S.A. - Instituição de',
      'CNPJ: 30.680.829/0001-43 CNPJ: 18.236.120/0001-58',
    ], HOJE)!
    expect(leitura.movimentos.map((m) => [m.data, m.valor, m.entreContas ?? false])).toEqual([
      ['2024-01-04', 2000, true],
      ['2024-01-11', -1050, false],
    ])
    expect(leitura.movimentos[1]!.descricao).toBe(
      'Transferência enviada pelo Pix AVENIDA LANCHES - 25.134.508/0001-03 - ITAÚ - UNIBANCO S.A. Agência: 690 Conta: 98917-3',
    )
    const itens = montarItens(leitura.movimentos, [], HOJE)
    expect(itens.map((i) => [i.campos.nome, i.incluir])).toEqual([
      ['Transferência recebida: FULANO DE TAL', true],
      ['Pix enviado: AVENIDA LANCHES', true],
    ])
    expect(itens[0]!.aviso).toContain('entre contas suas')
  })

  it('fatura antiga: pagamento sem sinal de menos continua desmarcado', () => {
    const leitura = lerPdfNubank([
      'FATURA 21 JAN 2024 EMISSÃO E ENVIO 14 JAN 2024',
      'Data do vencimento: 21 JAN 2024',
      'TRANSAÇÕES DE 14 DEZ A 14 JAN VALORES EM R$',
      '25 DEZ Pag*Steam 5,90',
      '27 DEZ Pagamento em 27 DEZ 32,16',
      '09 JAN Kitanda dos Anjos 19,20',
    ], HOJE)!
    const itens = montarItens(leitura.movimentos, [], HOJE)
    expect(itens.map((i) => [i.campos.data, i.campos.valor, i.incluir])).toEqual([
      ['2023-12-25', 590, true], ['2023-12-27', 3216, false], ['2024-01-09', 1920, true],
    ])
  })

  it('parcela de compra em 29 de fevereiro não gera data inválida', () => {
    const fatura = (periodo: string[]) => lerPdfNubank([
      'Esta é a sua fatura de março', 'Data de vencimento: 13 MAR 2025', ...periodo,
      '29 FEV Loja X - Parcela 13/18 R$ 45,90', '31 FEV Loja Y R$ 1,00',
    ], '2025-03-20')!.movimentos
    expect(fatura(['TRANSAÇÕES DE 06 FEV A 06 MAR']).map((m) => m.data)).toEqual(['2025-02-06'])
    expect(fatura([]).map((m) => m.data)).toEqual(['2024-02-29'])

    const livro = importar(DADOS_INICIAIS, montarItens(fatura([]), [], '2025-03-20'))
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
  })

  it('lê o saldo final do extrato com a data do fim do período', () => {
    const linhas = ['01 DE DEZEMBRO DE 2026 a 15 DE DEZEMBRO DE 2026 VALORES EM R$', 'Saldo final do período R$ 1.250,40',
      '01 DEZ 2026 Total de saídas - 5,00', 'Compra no débito 5,00']
    expect(lerPdfNubank(linhas, HOJE)!.saldo).toEqual({ valor: 125040, data: '2026-12-15' })
    expect(lerPdfNubank(linhas.slice(1), HOJE)!.saldo).toBeUndefined()
  })

  it('extrato com dia que não existe é ignorado', () => {
    const linhas = ['31 FEV 2025 Total de saídas - 5,00', 'Compra no débito 5,00', '01 MAR 2025 Total de saídas - 7,00', 'Compra no débito 7,00']
    expect(lerPdfNubank(linhas, HOJE)!.movimentos.map((m) => [m.data, m.valor])).toEqual([['2025-03-01', -700]])
  })

  it('devolve null quando não há lançamentos', () => {
    expect(lerPdfNubank(['Contrato de prestação de serviços'], HOJE)).toBeNull()
  })
})

describe('classificação e importação', () => {
  const mov = (descricao: string, valor: number, origem: 'conta' | 'cartao' = 'conta', data = '2026-12-02') =>
    ({ descricao, valor, origem, data })

  it('sugere categoria pelo nome', () => {
    expect(categoriaDoGasto('IFD*Restaurante Bom')).toBe('Restaurantes')
    expect(categoriaDoGasto('Uber *Trip')).toBe('Transporte')
    expect(categoriaDoGasto('Mercadolivre*Loja')).toBe('Compras')
    expect(categoriaDoGasto('Supermercado Dia')).toBe('Mercado')
    expect(categoriaDoGasto('Netflix.com')).toBe('Assinaturas')
    expect(categoriaDoGasto('Drogasil')).toBe('Saúde')
    expect(categoriaDoGasto('Fulano')).toBe('Outros')
  })

  it('escolhe tipo e nome curto, e só o extrato traz o pagamento da fatura', () => {
    const itens = montarItens([
      mov('Transferência enviada pelo Pix - FULANO DE TAL - •••.123', -4000),
      mov('Transferência recebida pelo Pix - EMPRESA LTDA', 250000),
      mov('Aplicação RDB', -30000),
      mov('Resgate RDB', 10000),
      mov('Pagamento de fatura', -100000),
      mov('Pagamento em 03 JAN', 100000, 'cartao'),
      mov('Estorno Loja X', 5000, 'cartao'),
    ], [], HOJE)
    expect(itens.map((i) => [i.campos.tipo, i.campos.categoria, i.incluir])).toEqual([
      ['gasto', 'Outros', true], ['ganho', 'Outros', true], ['investimento', 'Caixinha', true],
      ['resgate', 'Caixinha', true], ['fatura', 'Outros', true], ['fatura', 'Outros', false], ['ganho', 'Outros', true],
    ])
    expect(itens.map((i) => i.campos.pagamento)).toEqual([...Array(6).fill('conta'), 'cartao'])
    expect(itens[0]!.campos.nome).toBe('Pix enviado: FULANO DE TAL')
    expect(itens[0]!.campos.observacao).toContain('Transferência enviada pelo Pix')
    expect(itens.every((i) => i.campos.valor > 0)).toBe(true)
  })

  it('importar o mesmo arquivo de novo não duplica', () => {
    const movimentos = [mov('Café', -500), mov('Café', -500)]
    const primeira = montarItens(movimentos, [], HOJE)
    expect(new Set(primeira.map((i) => i.id)).size).toBe(2)
    const livro = importar(DADOS_INICIAIS, primeira)
    expect(livro.lancamentos.length).toBe(2)

    const segunda = montarItens(movimentos, livro.lancamentos, HOJE)
    expect(segunda.map((i) => [i.incluir, i.aviso])).toEqual([[false, 'Já importado antes.'], [false, 'Já importado antes.']])
    expect(importar(livro, segunda)).toBe(livro)
  })

  it('importar a fatura de novo passa para o cartão o que estava como conta, sem duplicar', () => {
    const movimentos = [mov('Uber', -2500, 'cartao'), mov('Padaria', -900, 'cartao')]
    const novo = importar(DADOS_INICIAIS, montarItens(movimentos, [], HOJE))
    // Como ficou salvo antes de existir a forma de pagamento, com o nome mudado pela pessoa.
    const antigo = { ...novo, lancamentos: novo.lancamentos.map((l) => ({ ...l, pagamento: 'conta' as const, nome: `Meu ${l.nome}` })) }
    const itens = montarItens(movimentos, antigo.lancamentos, HOJE)
    expect(itens.every((i) => i.incluir)).toBe(true)
    const depois = importar(antigo, itens)
    expect(depois.lancamentos.map((l) => [l.nome, l.pagamento])).toEqual([['Meu Uber', 'cartao'], ['Meu Padaria', 'cartao']])
    expect(montarItens(movimentos, depois.lancamentos, HOJE).some((i) => i.incluir)).toBe(false)
  })

  it('avisa quando já existe lançamento igual feito à mão e quando a data é futura', () => {
    const manual = { ...importar(DADOS_INICIAIS, montarItens([mov('Mercado', -8050)], [], HOJE)).lancamentos[0]!, id: 'manual' }
    const itens = montarItens([mov('Compra no débito - MERCADO', -8050), mov('Outra', -8050), mov('Depois', -100, 'conta', '2026-12-25')], [manual], HOJE)
    expect(itens.map((i) => i.incluir)).toEqual([false, true, false])
    expect(itens[2]!.aviso).toBe('Data no futuro.')
  })
})

describe('categorias aprendidas', () => {
  const mov = (descricao: string) => ({ descricao, valor: -900, origem: 'cartao' as const, data: '2026-12-10' })
  const salvo = (nome: string, categoria: string, data = '2026-11-10') =>
    ({ id: `${nome}${data}`, tipo: 'gasto' as const, pagamento: 'cartao' as const, nome, valor: 100, categoria, data, observacao: '', fixoId: null })
  const sugerida = (descricao: string, ...salvos: ReturnType<typeof salvo>[]) =>
    montarItens([mov(descricao)], salvos, HOJE)[0]!.campos.categoria

  it('repete a escolha da pessoa para o mesmo lugar, sem olhar a parcela', () => {
    expect(sugerida('Padaria do Zé', salvo('PADARIA DO ZE', 'Mercado'))).toBe('Mercado')
    expect(sugerida('Loja X - Parcela 3/6', salvo('Loja X - Parcela 2/6', 'Lazer'))).toBe('Lazer')
    expect(sugerida('Padaria do João', salvo('Padaria do Zé', 'Mercado'))).toBe('Restaurantes')
  })

  it('vale a escolha mais recente, e a automática não apaga uma escolha', () => {
    const salvos = [salvo('Fulano', 'Lazer', '2026-11-20'), salvo('Fulano', 'Saúde', '2026-10-01'), salvo('Fulano', 'Outros', '2026-12-01')]
    expect(sugerida('Fulano', ...salvos)).toBe('Lazer')
  })
})

describe('transações parecidas', () => {
  const mov = (descricao: string, valor: number) =>
    ({ descricao, valor, origem: 'conta' as const, data: '2026-12-02' })
  const salvos = importar(DADOS_INICIAIS, montarItens([mov('Café', -500)], [], HOJE)).lancamentos

  it('compra nova com data e valor de outra já importada continua marcada', () => {
    const arquivo = [mov('Café', -500), mov('Padaria', -500)]
    expect(montarItens(arquivo, salvos, HOJE).map((i) => i.incluir)).toEqual([false, true])
    const lote = montarItens([mov('Café', -500)], [], HOJE)
    expect(montarItens(arquivo, [], HOJE, lote).map((i) => i.incluir)).toEqual([false, true])
  })

  it('entrada e saída de mesmo valor não se confundem', () => {
    expect(montarItens([mov('Pix recebido', 500)], salvos, HOJE)[0]!.incluir).toBe(true)
    expect(montarItens([mov('Padaria', -500)], salvos, HOJE)[0]!.incluir).toBe(false)
  })
})

describe('vários arquivos de uma vez', () => {
  const mov = (descricao: string, valor: number, idExterno?: string, data = '2026-12-02') =>
    ({ descricao, valor, origem: 'conta' as const, data, ...(idExterno && { idExterno }) })

  it('o mesmo arquivo duas vezes no lote vem desmarcado no segundo', () => {
    const movimentos = [mov('Café', -500), mov('Café', -500), mov('Pix recebido', 1000)]
    const primeiro = montarItens(movimentos, [], HOJE)
    const segundo = montarItens(movimentos, [], HOJE, primeiro)
    expect(primeiro.every((i) => i.incluir)).toBe(true)
    expect(segundo.map((i) => i.aviso)).toEqual(Array(3).fill('Também está em outro arquivo desta importação.'))
  })

  it('extratos que se sobrepõem só repetem o período em comum', () => {
    const novembro = montarItens([mov('A', -100, 'x1'), mov('B', -200, 'x2')], [], HOJE)
    const dezembro = montarItens([mov('B', -200, 'x2'), mov('C', -300, 'x3')], [], HOJE, novembro)
    expect(dezembro.map((i) => i.incluir)).toEqual([false, true])
  })

  it('PDF e OFX do mesmo mês: o segundo formato vem desmarcado por data e valor', () => {
    const pdf = montarItens([mov('Compra no débito - MERCADO', -8050), mov('Café', -500), mov('Café', -500)], [], HOJE)
    const ofx = montarItens(
      [mov('Compra no débito - MERCADO', -8050, 'f1'), mov('Café', -500, 'f2'), mov('Café', -500, 'f3'), mov('Novo', -500, 'f4')],
      [], HOJE, pdf,
    )
    // Os três que já estavam no PDF ficam desmarcados; o quarto café é novo.
    expect(ofx.map((i) => i.incluir)).toEqual([false, false, false, true])
    expect(ofx[0]!.aviso).toBe('Outro arquivo desta importação tem um lançamento com esta data e valor.')
  })

  it('um item marcado duas vezes por engano entra uma vez só', () => {
    const itens = montarItens([mov('Café', -500)], [], HOJE)
    const livro = importar(DADOS_INICIAIS, [...itens, ...itens])
    expect(livro.lancamentos.length).toBe(1)
  })
})
