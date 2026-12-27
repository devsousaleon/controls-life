import { describe, expect, it } from 'vitest'
import script from '../../../../public/abertura.js?raw'
import { CORES_DO_SISTEMA } from '../../design/cor'

describe('tela de abertura', () => {
  it('usa as mesmas cores do sistema', () => {
    for (const { id, claro, escuro } of CORES_DO_SISTEMA) expect(script).toContain(`${id}: ['${claro}', '${escuro}']`)
  })
})
