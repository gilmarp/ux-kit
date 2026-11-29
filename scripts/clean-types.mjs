// Tira dos tipos os imports de CSS e da fonte, que não existem no pacote pronto.
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'lib/types/index.d.ts'
const text = readFileSync(file, 'utf8')
writeFileSync(file, text.split('\n').filter((line) => !/^import '.*';?$/.test(line)).join('\n'))
