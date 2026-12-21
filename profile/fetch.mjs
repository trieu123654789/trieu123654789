import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            weekday
            contributionLevel
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log(
      'No GITHUB_TOKEN found in environment. Skipping GitHub GraphQL fetch (cards will use sample data if profile/data/github.json is absent).'
    );
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  if (!login) {
    throw new Error('Missing "username" in profile/config.json');
  }

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'github-profile-cards-fetcher',
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL API error (${res.status}): ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found`);
  }

  const cc = user.contributionsCollection;
  const repoNodes = user.repositories?.nodes ?? [];
  const stars = repoNodes.reduce((sum, r) => sum + (r?.stargazerCount ?? 0), 0);

  const langTotals = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo?.languages?.edges ?? []) {
      const name = edge?.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) ?? {
        name,
        size: 0,
        color: edge.node.color || '#E1141A',
      };
      prev.size += edge.size ?? 0;
      langTotals.set(name, prev);
    }
  }

  const totalLangBytes = [...langTotals.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      size: l.size,
      percent: totalLangBytes > 0 ? (l.size / totalLangBytes) * 100 : 0,
      color: l.color,
    }));

  const weeks = (cc.contributionCalendar?.weeks ?? []).map((w) =>
    (w.contributionDays ?? []).map((d) => ({
      date: d.date,
      count: d.contributionCount,
      weekday: d.weekday,
      level: LEVEL_MAP[d.contributionLevel] ?? 0,
    }))
  );

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits:
        (cc.totalCommitContributions ?? 0) +
        (cc.restrictedContributionsCount ?? 0),
      prs: Math.max(
        user.pullRequests?.totalCount ?? 0,
        cc.totalPullRequestContributions ?? 0
      ),
      issues: Math.max(
        user.issues?.totalCount ?? 0,
        cc.totalIssueContributions ?? 0
      ),
      stars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: cc.contributionCalendar?.totalContributions ?? 0,
      weeks,
    },
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for @${user.login} to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
