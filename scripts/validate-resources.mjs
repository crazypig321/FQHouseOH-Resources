import { validateAll } from './lib/resources.mjs'

const { items, errors, warnings, scanned } = validateAll()

if (warnings.length > 0) {
  console.log(`⚠ 警告 ${warnings.length} 条：`)
  for (const w of warnings) console.log(`  - ${w}`)
}

if (errors.length > 0) {
  console.error(`✗ 资源校验失败，共 ${errors.length} 个错误：`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

const counts = Object.entries(scanned)
  .map(([type, ids]) => `${type}=${ids.length}`)
  .join('，')
console.log(`✓ 资源校验通过：共 ${items.length} 个资源（${counts}）`)
if (warnings.length > 0) {
  console.log(`（含 ${warnings.length} 条警告，不阻塞合并）`)
}
