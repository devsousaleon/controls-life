import { useEffect } from 'react'
import { IconeAjustes } from '../../../compartilhado/design/icones'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { programa } from '../../../compartilhado/infraestrutura/programa'
import { BotaoSubmenu } from '../../design/BotaoSubmenu'
import { PainelConfiguracoes } from './PainelConfiguracoes'

/** Só aparece no programa desktop: no navegador não há pasta para escolher. */
export function BotaoConfiguracoes() {
  const local = programa()?.local

  useEffect(() => {
    void local?.aviso().then((aviso) => aviso && mostrarRetorno(aviso.texto))
  }, [local])

  if (!local) return null
  return (
    <BotaoSubmenu nome="Configurações" icone={<IconeAjustes />} largura={400}>
      {(fechar) => <PainelConfiguracoes local={local} aoFechar={fechar} />}
    </BotaoSubmenu>
  )
}
