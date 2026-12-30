import { useEffect } from 'react'
import { IconeAjustes } from '../../../compartilhado/design/icones'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { ehAndroid } from '../../../compartilhado/infraestrutura/android'
import { programa } from '../../../compartilhado/infraestrutura/programa'
import { PainelAtualizacao } from '../../atualizacao/design/PainelAtualizacao'
import { BotaoSubmenu } from '../../design/BotaoSubmenu'
import { PainelConfiguracoes } from './PainelConfiguracoes'

/** No Android tem só as atualizações. No navegador não aparece: não há pasta para escolher. */
export function BotaoConfiguracoes() {
  const local = programa()?.local

  useEffect(() => {
    void local?.aviso().then((aviso) => aviso && mostrarRetorno(aviso.texto))
  }, [local])

  if (!local && !ehAndroid()) return null
  return (
    <BotaoSubmenu nome="Configurações" icone={<IconeAjustes />} largura={400}>
      {(fechar) => (local ? <PainelConfiguracoes local={local} aoFechar={fechar} /> : <PainelAtualizacao aoFechar={fechar} />)}
    </BotaoSubmenu>
  )
}
