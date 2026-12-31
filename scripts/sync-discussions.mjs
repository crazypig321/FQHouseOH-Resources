import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || ''
const repoFull = process.env.GITHUB_REPOSITORY || 'crazypig321/FQHouseOH-Resources'
const [owner, name] = repoFull.split('/')

if (!token) {
  console.error('缺少 GH_TOKEN / GITHUB_TOKEN 环境变量')
  process.exit(1)
}

const query = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    hasDiscussionsEnabled
    discussionCategories(first: 20) {
      nodes { name slug emoji description isAnswerable }
    }
    discussions(first: 20, orderBy: { field: UPDATED_AT, direction: DESC }) {
      nodes {
        number
        title
        url
        createdAt
        updatedAt
        upvoteCount
        category { name slug emoji }
        author { login avatarUrl }
        comments { totalCount }
        bodyText
      }
    }
  }
}`

async function main() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'FQHouseOH-Resources-Sync'
    },
    body: JSON.stringify({ query, variables: { owner, name } })
  })
  const json = await res.json()
  if (!res.ok || json.errors) {
    throw new Error(json.errors ? JSON.stringify(json.errors) : `HTTP ${res.status}`)
  }
  const repo = json.data.repository
  if (!repo.hasDiscussionsEnabled) {
    throw new Error('仓库尚未启用 GitHub Discussions')
  }
  const categories = (repo.discussionCategories.nodes || []).map((c) => ({
    name: c.name,
    slug: c.slug,
    emoji: c.emoji || '',
    description: c.description || '',
    isAnswerable: c.isAnswerable === true
  }))
  const discussions = (repo.discussions.nodes || []).map((d) => ({
    number: d.number,
    title: d.title,
    url: d.url,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    upvoteCount: d.upvoteCount || 0,
    category: d.category
      ? { name: d.category.name, slug: d.category.slug, emoji: d.category.emoji || '' }
      : null,
    author: d.author ? { login: d.author.login, avatarUrl: d.author.avatarUrl || '' } : null,
    comments: d.comments ? d.comments.totalCount : 0,
    excerpt: String(d.bodyText || '').replace(/\s+/g, ' ').trim().slice(0, 180)
  }))

  const outDir = path.join(ROOT, 'docs', 'public', 'community')
  fs.mkdirSync(outDir, { recursive: true })
  const outFile = path.join(outDir, 'discussions.json')
  const data = {
    schema: 'fqhouse-community@1',
    generatedAt: new Date().toISOString(),
    repo: repoFull,
    categories,
    discussions
  }
  fs.writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n', 'utf8')
  console.log(`✓ 已同步社区数据：${categories.length} 个分类，${discussions.length} 个讨论`)
}

main().catch((e) => {
  console.error('同步社区数据失败：', e.message)
  process.exit(1)
})
