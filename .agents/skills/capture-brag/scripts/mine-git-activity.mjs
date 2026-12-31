#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import path from 'node:path';

const USAGE = `Usage: node .agents/skills/capture-brag/scripts/mine-git-activity.mjs [options]

Mine recent git commits (and optionally merged GitHub PRs) into a Markdown
draft block suitable for appending to brag-logs/YYYY.md.

Options:
  --repo <path>       Path to git repository (default: current working directory)
  --days <n>          Number of days to look back (default: 14, positive integer)
  --author <value>    Filter commits by author name/email, or "@me" for git config user
  --gh-prs            Include merged GitHub PRs via gh CLI (fails gracefully if unavailable)
  -h, --help          Show this help message
`;

function parseArgs(argv) {
  const options = {
    repo: process.cwd(),
    days: 14,
    author: null,
    ghPrs: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      options.help = true;
      return options;
    }

    if (arg === '--gh-prs') {
      options.ghPrs = true;
      continue;
    }

    let flag = arg;
    let value = null;
    const eqIndex = arg.indexOf('=');
    if (eqIndex !== -1) {
      flag = arg.slice(0, eqIndex);
      value = arg.slice(eqIndex + 1);
    }

    if (flag === '--repo' || flag === '--days' || flag === '--author') {
      if (value === null) {
        if (i + 1 >= argv.length) {
          throw new Error(`Missing value for ${flag}.`);
        }
        value = argv[i + 1];
        i += 1;
      }

      if (flag === '--repo') {
        if (!value.trim()) {
          throw new Error('--repo cannot be empty.');
        }
        options.repo = value;
      } else if (flag === '--days') {
        if (!/^[1-9]\d*$/.test(value)) {
          throw new Error(`--days must be a positive integer, received "${value}".`);
        }
        const parsed = Number.parseInt(value, 10);
        if (!Number.isSafeInteger(parsed) || parsed < 1) {
          throw new Error(`--days must be a positive safe integer, received "${value}".`);
        }
        options.days = parsed;
      } else if (flag === '--author') {
        if (!value.trim()) {
          throw new Error('--author cannot be empty.');
        }
        options.author = value.trim();
      }
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  return options;
}

function runCommand(command, args, cwd) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 10 * 1024 * 1024,
  });
}

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

function redactLocalPaths(text) {
  return text
    .replace(/\/home\/[^\s)'"`,;]+/g, '<local-path>')
    .replace(/\/Users\/[^\s)'"`,;]+/g, '<local-path>')
    .replace(/[A-Za-z]:\\Users\\[^\s)'"`,;]+/g, '<local-path>');
}

function resolveAuthorFilter(rawAuthor, repoPath) {
  if (!rawAuthor) {
    return { filter: null, note: null };
  }

  if (rawAuthor !== '@me') {
    return { filter: rawAuthor, note: null };
  }

  for (const key of ['user.email', 'user.name']) {
    try {
      const value = runCommand('git', ['config', key], repoPath).trim();
      if (value) {
        return { filter: value, note: null };
      }
    } catch {
      // Try next git config key.
    }
  }

  return {
    filter: null,
    note: 'Could not resolve `--author "@me"` from git config (`user.email` / `user.name`); showing all authors.',
  };
}

function assertGitRepo(repoPath, repoLabel) {
  try {
    const output = runCommand('git', ['rev-parse', '--is-inside-work-tree'], repoPath).trim();
    if (output !== 'true') {
      throw new Error(`"${repoLabel}" is not inside a git work tree.`);
    }
  } catch {
    throw new Error(`Unable to read git repository "${repoLabel}". Verify --repo points to a valid git repository.`);
  }
}

function collectCommits(repoPath, sinceDate, authorFilter) {
  const fieldSep = '\x1f';
  const recordSep = '\x1e';
  const args = [
    'log',
    `--since=${sinceDate}T00:00:00Z`,
    '--date=short',
    `--pretty=format:%h${fieldSep}%ad${fieldSep}%an${fieldSep}%s${recordSep}`,
  ];

  if (authorFilter) {
    args.push(`--author=${authorFilter}`);
  }

  const output = runCommand('git', args, repoPath);
  if (!output.trim()) {
    return [];
  }

  return output
    .split(recordSep)
    .map((entry) => entry.replace(/^\r?\n/, '').trimEnd())
    .filter(Boolean)
    .map((entry) => {
      const [hash = '', date = '', author = '', subject = ''] = entry.split(fieldSep);
      return {
        hash: hash.trim(),
        date: date.trim(),
        author: author.trim(),
        subject: redactLocalPaths(subject.trim()),
      };
    });
}

function summarizeBody(body) {
  if (!body || typeof body !== 'string') {
    return '';
  }

  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#') && !line.startsWith('<!--'));

  const firstContent = lines
    .map((line) => line.replace(/^[>*\-\s]+/, '').trim())
    .find((line) => line.length > 0);

  if (!firstContent) {
    return '';
  }

  const cleaned = redactLocalPaths(firstContent.replace(/\s+/g, ' '));
  return cleaned.length > 140 ? `${cleaned.slice(0, 137)}...` : cleaned;
}

function collectMergedPrs(repoPath, sinceDate) {
  try {
    const raw = runCommand(
      'gh',
      [
        'pr',
        'list',
        '--author',
        '@me',
        '--state',
        'merged',
        '--search',
        `merged:>=${sinceDate}`,
        '--json',
        'title,url,mergedAt,body',
        '--limit',
        '50',
      ],
      repoPath
    );

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { prs: [], note: 'Unexpected JSON output from `gh pr list`; skipped PR section.' };
    }

    return {
      prs: parsed.map((pr) => ({
        title: redactLocalPaths(String(pr.title ?? '').trim()),
        url: String(pr.url ?? '').trim(),
        mergedAt: String(pr.mergedAt ?? '').slice(0, 10),
        summary: summarizeBody(pr.body),
      })),
      note: null,
    };
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        prs: [],
        note: '`gh` CLI is not installed or not in PATH; skipped merged PR lookup.',
      };
    }

    const stderr = error && typeof error.stderr === 'string' ? error.stderr.toLowerCase() : '';
    if (stderr.includes('auth') || stderr.includes('login') || stderr.includes('token')) {
      return {
        prs: [],
        note: '`gh` CLI is not authenticated (`gh auth login`); skipped merged PR lookup.',
      };
    }

    return {
      prs: [],
      note: 'Unable to fetch merged PRs via `gh` (repository may lack a GitHub remote, access, or network); skipped merged PR lookup.',
    };
  }
}

function buildMarkdown({ today, days, sinceDate, repoLabel, authorLabel, notes, commits, includePrs, prs }) {
  const lines = [];
  lines.push(`### Captured ${today} (last ${days} days)`);
  lines.push('');
  lines.push(`- **Repo:** \`${repoLabel}\``);
  lines.push(`- **Window:** ${sinceDate} to ${today}`);
  lines.push(`- **Author filter:** ${authorLabel}`);
  lines.push('- **Status:** raw / needs review');

  for (const note of notes) {
    lines.push(`- **Note:** ${note}`);
  }

  lines.push('');
  lines.push('#### Commits by Date');
  lines.push('');

  if (commits.length === 0) {
    lines.push('_No commits found in this window._');
  } else {
    const byDate = new Map();
    for (const commit of commits) {
      const bucket = byDate.get(commit.date) ?? [];
      bucket.push(commit);
      byDate.set(commit.date, bucket);
    }

    const sortedDates = [...byDate.keys()].sort((a, b) => b.localeCompare(a));
    for (const date of sortedDates) {
      lines.push(`**${date}**`);
      for (const commit of byDate.get(date)) {
        const authorSuffix = authorLabel === 'all' && commit.author ? ` (${commit.author})` : '';
        lines.push(`- \`${commit.hash}\` ${commit.subject}${authorSuffix}`);
      }
      lines.push('');
    }
  }

  if (includePrs) {
    lines.push('#### Merged Pull Requests');
    lines.push('');
    if (prs.length === 0) {
      lines.push('_No merged pull requests retrieved for this window._');
    } else {
      for (const pr of prs) {
        const titlePart = pr.url ? `[${pr.title || pr.url}](${pr.url})` : pr.title || '(untitled PR)';
        const datePart = pr.mergedAt ? ` (${pr.mergedAt})` : '';
        const summaryPart = pr.summary ? ` — ${pr.summary}` : '';
        lines.push(`- ${titlePart}${datePart}${summaryPart}`);
      }
    }
    lines.push('');
  }

  lines.push('#### Needs Review');
  lines.push('');
  lines.push('- Group related commits/PRs into outcome-based entries (`Action -> Result -> Evidence`).');
  lines.push('- Confirm personal ownership, scope, trade-offs, and any measured metrics before promoting to `source-of-truth/`.');
  lines.push('- Strip proprietary client names, secrets, internal ticket/endpoint details, and personal paths before committing.');

  return `${lines.join('\n')}\n`;
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error.message}`);
    console.error('Run with --help for usage.');
    process.exit(1);
  }

  if (options.help) {
    process.stdout.write(USAGE);
    return;
  }

  const resolvedRepo = path.resolve(options.repo);
  const repoLabel = path.basename(resolvedRepo) || 'repository';

  try {
    assertGitRepo(resolvedRepo, repoLabel);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }

  const now = new Date();
  const today = formatUtcDate(now);
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  since.setUTCDate(since.getUTCDate() - options.days);
  const sinceDate = formatUtcDate(since);

  const notes = [];
  const { filter: authorFilter, note: authorNote } = resolveAuthorFilter(options.author, resolvedRepo);
  if (authorNote) {
    notes.push(authorNote);
  }

  let commits;
  try {
    commits = collectCommits(resolvedRepo, sinceDate, authorFilter);
  } catch {
    console.error(`Error: Failed to read git log for "${repoLabel}".`);
    process.exit(1);
  }

  let prs = [];
  if (options.ghPrs) {
    const prResult = collectMergedPrs(resolvedRepo, sinceDate);
    prs = prResult.prs;
    if (prResult.note) {
      notes.push(prResult.note);
    }
  }

  let authorLabel = 'all';
  if (authorFilter) {
    if (options.author === '@me') {
      authorLabel = '@me';
    } else if (authorFilter.includes('@')) {
      authorLabel = 'custom email filter';
    } else {
      authorLabel = authorFilter;
    }
  }

  const markdown = buildMarkdown({
    today,
    days: options.days,
    sinceDate,
    repoLabel,
    authorLabel,
    notes,
    commits,
    includePrs: options.ghPrs,
    prs,
  });

  process.stdout.write(markdown);
}

main();
