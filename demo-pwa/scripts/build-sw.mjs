import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = new URL('../dist/', import.meta.url)
const root = fileURLToPath(output)
const files = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).map(encodeURIComponent).join('/'))
  .sort()
const template = await readFile(new URL('./worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(template)
for (const file of files) hash.update(file).update(await readFile(new URL(file, output)))
await writeFile(new URL('sw.js', output), template
  .replace('/* BUILD_VERSION */ null', JSON.stringify(hash.digest('hex').slice(0, 16)))
  .replace('/* PRECACHE_FILES */ null', JSON.stringify(files)))
console.log(`Precache prepared for ${files.length} production files`)
