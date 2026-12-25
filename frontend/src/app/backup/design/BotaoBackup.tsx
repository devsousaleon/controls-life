import { IconeSalvar } from '../../../compartilhado/design/icones'
import { BotaoSubmenu } from '../../design/BotaoSubmenu'
import { PainelBackup } from './PainelBackup'

export function BotaoBackup() {
  return (
    <BotaoSubmenu nome="Backup" icone={<IconeSalvar />} largura={360}>
      {(fechar) => <PainelBackup aoFechar={fechar} />}
    </BotaoSubmenu>
  )
}
