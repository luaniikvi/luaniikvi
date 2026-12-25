import { readFile, mkdir, writeFile } from 'node:fs/promises'

const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Leaving cached data unchanged. Render uses a labeled sample without a cache.')
  process.exit(0)
}

const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url)))
async function query(source, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: source, variables }),
  })
  if (!response.ok) throw Error('GitHub HTTP ' + response.status)
  const { data, errors } = await response.json()
  if (errors || !data) throw Error(JSON.stringify(errors))
  return data
}

const { user } = await query(
  `query($username:String!) {
  user(login:$username) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`,
  { username },
)
if (!user) throw Error('GitHub user not found')
const c = user.contributionsCollection
const result = {
  username,
  calendar: c.contributionCalendar,
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  followers: user.followers.totalCount,
  stars: 0,
  repos: 0,
  languages: {},
}
const fields = 'languages(first:100,after:$cursor){edges{size node{name}} pageInfo{hasNextPage endCursor}}'
let after = null
do {
  const {
    user: { repositories },
  } = await query(
    `query($username:String!, $after:String, $cursor:String){
    user(login:$username) {
      repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER]){
        nodes { id stargazerCount isFork ${fields} }
        pageInfo { hasNextPage endCursor }
      }
    }
  }`,
    { username, after, cursor: null },
  )
  for (const repo of repositories.nodes) {
    result.repos++
    result.stars += repo.stargazerCount
    if (repo.isFork) continue
    let page = repo.languages
    while (page) {
      for (const { size, node } of page.edges)
        result.languages[node.name] = (result.languages[node.name] ?? 0) + size
      if (!page.pageInfo.hasNextPage) break
      const more = await query(
        `query($id:ID!, $cursor:String){
        node(id:$id){... on Repository { ${fields} }}
      }`,
        { id: repo.id, cursor: page.pageInfo.endCursor },
      )
      page = more.node.languages
    }
  }
  after = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null
} while (after)

await mkdir(new URL('data/', import.meta.url), { recursive: true })
await writeFile(new URL('data/github.json', import.meta.url), JSON.stringify(result, null, 2))
