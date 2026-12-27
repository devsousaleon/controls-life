import type { ReactNode } from 'react'
import { SvgIcon, type SvgIconProps } from '@mui/material'

/** Ícones de traço do sistema, todos com a mesma espessura. */
function criarIcone(desenho: ReactNode) {
  return function Icone(props: SvgIconProps) {
    return (
      <SvgIcon {...props}>
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {desenho}
        </g>
      </SvgIcon>
    )
  }
}

export const IconeMoeda = criarIcone(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M15 9.2c-.5-1-1.6-1.6-3-1.6-1.7 0-2.900.8-2.9 2.1 0 3 6 1.6 6 4.6 0 1.3-1.3 2.1-3.1 2.1-1.5 0-2.7-.6-3.2-1.7M12 5.8v1.8M12 16.4v1.8" />
  </>,
)

export const IconeCalendario = criarIcone(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8.5 15l2.3 2.3 4.7-4.3" />
  </>,
)

export const IconeDigital = criarIcone(
  <path d="M6.8 4.3a9.8 9.8 0 0 1 10.4 0M4.3 14.5V12a7.7 7.7 0 0 1 15.4 0v2.5M7.3 18.8c.5-1.900.6-4 .6-6.8a4.1 4.1 0 0 1 8.2 0c0 3.1-.1 5.5-.7 8M12 11.7c0 4-.3 6.7-1.2 9.3" />,
)

export const IconeMes = criarIcone(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.3h.01M12 17.3h.01" />
  </>,
)

export const IconeAno = criarIcone(<path d="M4 20.5h16M6.5 17v-5M12 17V5M17.5 17V9" />)

export const IconePeriodo = criarIcone(<path d="M4 6v12M20 6v12M7.5 12h9M10 9.2 7.2 12l2.8 2.8M14 9.2l2.8 2.8-2.8 2.8" />)

export const IconeNovo = criarIcone(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </>,
)

export const IconeImportar = criarIcone(
  <path d="M4 9.5 12 4l8 5.5zM5 20.5h4M15 20.5h4M6 12.5V17M18 12.5V17M12 12v8M9.3 17.5 12 20.2l2.7-2.7" />,
)

export const IconeCategorias = criarIcone(
  <>
    <path d="M11.5 3.5H5A1.5 1.5 0 0 0 3.5 5v6.5l8.6 8.6a1.5 1.5 0 0 0 2.1 0l5.9-5.9a1.5 1.5 0 0 0 0-2.1z" />
    <circle cx="8" cy="8" r="1.2" />
  </>,
)

export const IconePaleta = criarIcone(
  <>
    <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.9-1.8 0-1.4-1-1.5-1-2.7 0-.9.7-1.5 1.7-1.5h2.2c2.1 0 3.7-1.5 3.7-3.7 0-4.2-3.9-7.3-8.5-7.3z" />
    <path d="M7.7 12h.01M9.7 8h.01M14.3 7.5h.01" strokeWidth="2.6" />
  </>,
)

export const IconeEditar = criarIcone(<path d="M4 20l1-4L16 5a1.8 1.8 0 0 1 3 3L8 19zM14 7l3 3" />)

export const IconeLixeira = criarIcone(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13M10.3 11v5.5M13.7 11v5.5" />)

export const IconeSetaEsquerda = criarIcone(<path d="M14.5 6l-6 6 6 6" />)
export const IconeSetaDireita = criarIcone(<path d="M9.5 6l6 6-6 6" />)
export const IconeSetaBaixo = criarIcone(<path d="M7 10l5 5 5-5" />)
export const IconeSalvar = criarIcone(<path d="M12 3.5v10.5M7.5 9.5 12 14l4.5-4.5M4 16v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V16" />)
export const IconeRecuperar = criarIcone(<path d="M12 14V3.5M7.5 8 12 3.5 16.5 8M4 16v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V16" />)
export const IconePasta = criarIcone(<path d="M3.5 7.5v10a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2H12l-2-2.5H5.5a2 2 0 0 0-2 2z" />)
export const IconeAjustes = criarIcone(<path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5" />)
export const IconeAcoes = criarIcone(<path d="M12 5.5h.01M12 12h.01M12 18.5h.01" strokeWidth="2.8" />)
export const IconeIniciar = criarIcone(<path d="M8 5.5v13l10.5-6.5z" />)
export const IconePular = criarIcone(<path d="M5.5 6v12l8.5-6zM18 6v12" />)
export const IconeVoltar = criarIcone(<path d="M8.5 5 4.5 9l4 4M5 9h9a5 5 0 0 1 0 10H9" />)
export const IconeMover = criarIcone(<path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5" />)
export const IconeSino = criarIcone(<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />)
export const IconeFechar = criarIcone(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />)
export const IconeMais = criarIcone(<path d="M12 5.5v13M5.5 12h13" />)
export const IconeRelogio = criarIcone(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7v5l3.2 2" />
  </>,
)
export const IconeRepetir = criarIcone(<path d="M4.5 11.5V10a3 3 0 0 1 3-3h12M16.5 4l3 3-3 3M19.5 12.5V14a3 3 0 0 1-3 3h-12M7.5 20l-3-3 3-3" />)
export const IconePilha = criarIcone(<path d="M12 4 3.5 8.5 12 13l8.5-4.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5" />)
export const IconeLista = criarIcone(<path d="M4 6.5l1.5 1.5L8 5.5M4 13l1.5 1.5L8 12M11.5 7H20M11.5 13.5H20M11.5 19H20M5 19h1.5" />)
export const IconeNotas = criarIcone(<path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4" />)
export const IconeCafe = criarIcone(<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v2.5M12.5 3.5v2.5" />)
export const IconeLua = criarIcone(<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />)
