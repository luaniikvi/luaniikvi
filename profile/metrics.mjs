export function sampleData() {
  const weeks = []
  let totalContributions = 0
  for (let i = 0; i < 365; i++) {
    if (i % 7 === 0) weeks.push({ contributionDays: [] })
    const date = new Date(Date.UTC(2025, 0, 5 + i)).toISOString().slice(0, 10)
    const level = i >= 211 && i <= 232 ? 2 : Math.floor(Math.abs(Math.sin(75 * i + 1) * 1739) % 6) - 1
    const contributionCount = Math.max(0, level)
    totalContributions += contributionCount
    weeks.at(-1).contributionDays.push({ date, contributionCount, level: contributionCount })
  }
  return {
    calendar: { weeks, totalContributions },
    commits: 354,
    prs: 28,
    issues: 15,
    stars: 64,
    repos: 12,
    languages: { Java: 35, TypeScript: 26, 'C++': 20, Python: 12, JavaScript: 7 },
  }
}

export function streaks(calendar) {
  const days = calendar.weeks.flatMap((w) => w.contributionDays)
  let longest = [],
    current = []
  for (const day of days) {
    if (day.contributionCount) {
      current.push(day)
      if (current.length > longest.length) longest = current
    } else if (day !== days.at(-1)) current = []
  }
  return { days, current, longest }
}

// Largest remainders keep the legend and all 100 cells in agreement.
export function percentages(sizes) {
  const entries = Object.entries(sizes)
    .filter(([, size]) => size > 0)
    .sort((a, b) => b[1] - a[1])
  if (entries.length > 6) entries.push(['Other', entries.splice(5).reduce((n, e) => n + e[1], 0)])
  const sum = entries.reduce((n, e) => n + e[1], 0)
  const parts = entries.map(([name, size]) => {
    const exact = (size * 100) / sum
    return { name, count: Math.floor(exact), remainder: exact % 1 }
  })
  const left = 100 - parts.reduce((n, e) => n + e.count, 0)
  for (const p of [...parts].sort((a, b) => b.remainder - a.remainder).slice(0, left)) p.count++
  return parts.filter((p) => p.count)
}
