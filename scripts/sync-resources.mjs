import fs from 'node:fs'
import path from 'node:path'
import { ROOT, PUBLIC_RESOURCES_DIR, validateAll, buildCatalog, RESOURCE_TYPES } from './lib/resources.mjs'

const { items, errors, warnings } = validateAll()

if (warnings.length > 0) {
  console.log(`⚠ 警告 ${warnings.length} 条：`)
  for (const w of warnings) console.log(`  - ${w}`)
}

if (errors.length > 0) {
  console.error(`✗ 资源校验失败，共 ${errors.length} 个错误：`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

fs.rmSync(PUBLIC_RESOURCES_DIR, { recursive: true, force: true })
fs.mkdirSync(PUBLIC_RESOURCES_DIR, { recursive: true })

for (const item of items) {
  const dest = path.join(PUBLIC_RESOURCES_DIR, item.type, item.id)
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(item.dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    fs.copyFileSync(path.join(item.dir, entry.name), path.join(dest, entry.name))
  }
}

const catalog = buildCatalog(items, RESOURCE_TYPES)
fs.writeFileSync(path.join(PUBLIC_RESOURCES_DIR, 'index.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8')
fs.writeFileSync(path.join(PUBLIC_RESOURCES_DIR, '.nojekyll'), '')

const rel = path.relative(ROOT, PUBLIC_RESOURCES_DIR)
console.log(`✓ 已同步 ${items.length} 个资源到 ${rel}，并生成 index.json 目录索引`)
