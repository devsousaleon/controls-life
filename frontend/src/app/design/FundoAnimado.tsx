/** Fundo decorativo: luzes e anéis que se movem devagar, na cor escolhida para o sistema. */
export function FundoAnimado() {
  return (
    <div className="fundo" aria-hidden="true">
      <span className="fundo__luz fundo__luz--a" />
      <span className="fundo__luz fundo__luz--b" />
      <span className="fundo__luz fundo__luz--c" />
      <span className="fundo__anel fundo__anel--a" />
      <span className="fundo__anel fundo__anel--b" />
      <span className="fundo__anel fundo__anel--c" />
    </div>
  )
}
