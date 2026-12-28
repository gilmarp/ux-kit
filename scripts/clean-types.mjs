// Removes the CSS and font imports from the types, they do not exist in the final package.
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'lib/types/index.d.ts'
const text = readFileSync(file, 'utf8')
writeFileSync(file, text.split('\n').filter((line) => !/^import '.*';?$/.test(line)).join('\n'))
