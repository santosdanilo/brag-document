#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const AUX_FILES = new Set([
  'job-description.md',
  'job-to-evidence-matrix.md',
  'cover-letter.md',
  'recruiter-response.md',
  'screening-answers.md',
  'application-email.md',
  'angela-follow-up-response.md',
]);

const GAP_CATEGORIES = [
  { category: 'Python', regex: /\b(python|django|fastapi|flask)\b/i },
  { category: 'Go / Golang', regex: /\bGo\b|\bgolang\b/ },
  { category: 'Java / Spring', regex: /\bjava\b(?!script)|\bspring\b/i },
  {
    category: 'AWS / Cloud',
    regex: /\b(aws|azure|gcp|cloud|ecs|fargate|lambda|sqs|aurora|codepipeline|codebuild)\b/i,
  },
  {
    category: 'Docker / Kubernetes',
    regex: /\b(docker|kubernetes|k8s|containerized|containers?|helm)\b/i,
  },
  { category: 'GraphQL', regex: /\bgraphql\b/i },
  {
    category: 'System Design / Architecture',
    regex:
      /\b(system design|distributed (?:system|systems|architecture|architectures)|message queues?|scalable[\w\s,-]*architecture|high(?:ly)? available|scalability)\b/i,
  },
  {
    category: 'Backend / API Depth',
    regex:
      /\b(backend|node\.js|nodejs|nestjs|express|rest(?:ful)?|api(?:s)?|prisma|orm|thrift|web services)\b/i,
  },
  { category: 'React Experience Depth', regex: /\breact\b(?!\s+native)/i },
  {
    category: 'Leadership / People Management',
    regex:
      /\b(mentor(?:ing)?|coach(?:ing)?|people management|tech lead|engineering manager|team lead|define standards)\b/i,
  },
  {
    category: 'AI / LLM Production',
    regex: /\b(ai|llm|agent|agents|claude code|cursor|codex|mcp|rag|machine learning|ml)\b/i,
  },
  {
    category: 'CI/CD / DevOps',
    regex:
      /\b(ci\/cd|devops|codepipeline|codebuild|github actions|gitlab ci|jenkins|terraform|ansible|linux|deployment pipeline)\b/i,
  },
  {
    category: 'Database / SQL / NoSQL',
    regex:
      /\b(sql|nosql|postgres(?:ql)?|mysql|mongodb|redis|database(?:s)?|large datasets|data-intensive|querying)\b/i,
  },
  {
    category: 'Testing / QA',
    regex: /\b(jest|cypress|playwright|storybook|testing library|unit test|e2e|end-to-end test|qa)\b/i,
  },
  {
    category: 'Mobile',
    regex: /\b(mobile|react native|ios|android|flutter|ionic|swift|kotlin)\b/i,
  },
  {
    category: 'Security / Auth',
    regex: /\b(security|secure|oauth|sso|auth0|rbac|compliance|dkim|dmarc|spf)\b/i,
  },
  { category: 'Ruby / Rails', regex: /\b(ruby|rails)\b/i },
  { category: 'C# / .NET', regex: /c#|\.net\b|\bdotnet\b/i },
  { category: 'PHP', regex: /\b(php|laravel|symfony)\b/i },
];

const PRIVACY_CHECKS = [
  { name: 'email address', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/ },
  { name: 'unix home path', regex: /\/home\/[a-zA-Z0-9_-]+\// },
  { name: 'macOS Users path', regex: /\/Users\/[a-zA-Z0-9_-]+\// },
  { name: 'Windows Users path', regex: /C:\\Users\\/i },
  { name: 'currency amount', regex: /(?:R?\$|€|£)\s*\d|\b(?:USD|EUR|GBP|BRL)\s*\d/i },
  { name: 'phone number', regex: /\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,5}[\s.-]?\d{4}\b/ },
];

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    write: false,
    stdout: false,
    json: false,
    asOf: formatLocalDate(new Date()),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--write') {
      args.write = true;
    } else if (arg === '--stdout') {
      args.stdout = true;
    } else if (arg === '--json') {
      args.json = true;
    } else if (arg === '--root') {
      const value = argv[++i];
      if (!value) fail('Missing value for --root');
      args.root = path.resolve(value);
    } else if (arg.startsWith('--root=')) {
      args.root = path.resolve(arg.slice('--root='.length));
    } else if (arg === '--as-of') {
      const value = argv[++i];
      if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        fail('Invalid or missing value for --as-of (expected YYYY-MM-DD)');
      }
      args.asOf = value;
    } else if (arg.startsWith('--as-of=')) {
      const value = arg.slice('--as-of='.length);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        fail('Invalid value for --as-of (expected YYYY-MM-DD)');
      }
      args.asOf = value;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/pipeline-report.mjs [--root <dir>] [--write] [--stdout] [--json] [--as-of YYYY-MM-DD]'
      );
      process.exit(0);
    } else {
      fail(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function formatLocalDate(date) {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoUtcMs(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function exists(p) {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

function escapeCell(value) {
  return String(value ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim() || '—';
}

function sanitizeText(raw) {
  if (!raw) return null;
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted]');
  cleaned = cleaned.replace(/https?:\/\/\S+/g, '').trim();
  cleaned = cleaned.replace(/(?:R?\$|€|£)\s*[\d.,]+(?:\s*-\s*[\d.,]+)?(?:\s*\/\s*\w+)?/gi, '').trim();
  cleaned = cleaned.replace(/\b(?:USD|EUR|GBP|BRL)\s*[\d.,kK]+(?:\s*[–-]\s*[\d.,kK]+)?(?:\s*\/\s*\w+)?/gi, '').trim();
  cleaned = cleaned.replace(/\/(?:home|Users)\/[a-zA-Z0-9_-]+\/\S*/g, '').trim();
  cleaned = cleaned.replace(/C:\\Users\\\S*/gi, '').trim();
  cleaned = cleaned.replace(/\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,5}[\s.-]?\d{4}\b/g, '').trim();
  cleaned = cleaned.replace(/\s{2,}/g, ' ').replace(/[;,]\s*$/, '').trim();
  return cleaned || null;
}

function prettifySlug(slug) {
  return slug
    .split('-')
    .map((part) => (part.length ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

function findMainMd(processDir, slug) {
  const exact = `${slug}.md`;
  const files = fs
    .readdirSync(processDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));

  if (files.includes(exact)) return exact;
  return files.find((name) => !AUX_FILES.has(name)) ?? null;
}

function scanProcessBucket(root, bucket, asOfMs) {
  const bucketDir = path.join(root, 'hiring-processes', bucket);
  if (!exists(bucketDir)) return [];

  const entries = fs
    .readdirSync(bucketDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const processes = [];
  for (const entry of entries) {
    const slug = entry.name;
    const processDir = path.join(bucketDir, slug);
    const dirFiles = fs.readdirSync(processDir);
    const mainMdName = findMainMd(processDir, slug);

    let title = prettifySlug(slug);
    let startDate = null;
    let lastUpdate = null;
    let status = bucket === 'completed' ? 'Closed' : 'Active';

    if (mainMdName) {
      const content = fs.readFileSync(path.join(processDir, mainMdName), 'utf8');
      const headingMatch = /^#{1,2}\s+(.+)$/m.exec(content);
      if (headingMatch) title = sanitizeText(headingMatch[1]) ?? title;

      const startMatch = /^(?:-\s+)?\*\*(?:Start [Dd]ate|Registered):\*\*\s*(\d{4}-\d{2}-\d{2})/m.exec(
        content
      );
      if (startMatch) startDate = startMatch[1];

      const lastMatch = /^(?:-\s+)?\*\*Last [Uu]pdate:\*\*\s*(\d{4}-\d{2}-\d{2})/m.exec(content);
      if (lastMatch) lastUpdate = lastMatch[1];

      const statusMatch = /^(?:-\s+)?\*\*Status:\*\*\s*(.+)$/m.exec(content);
      if (statusMatch) status = sanitizeText(statusMatch[1]) ?? status;
    }

    const artifacts = {
      matrix: dirFiles.includes('job-to-evidence-matrix.md'),
      resumeYaml: dirFiles.includes('resume.yaml'),
      resumePdf: dirFiles.some((f) => f === 'resume.pdf' || f.endsWith('-resume.pdf')),
      coverLetter: dirFiles.includes('cover-letter.md'),
    };

    let daysSinceUpdate = null;
    let stale = false;
    if (bucket === 'in-progress' && lastUpdate && asOfMs !== null) {
      const lastMs = parseIsoUtcMs(lastUpdate);
      if (lastMs !== null) {
        daysSinceUpdate = Math.floor((asOfMs - lastMs) / 86_400_000);
        stale = daysSinceUpdate > 14;
      }
    }

    const relMainPath = mainMdName
      ? `${bucket}/${slug}/${mainMdName}`
      : `${bucket}/${slug}`;
    const relMatrixPath = artifacts.matrix
      ? `${bucket}/${slug}/job-to-evidence-matrix.md`
      : null;

    processes.push({
      bucket,
      slug,
      title,
      mainMdName,
      relMainPath,
      relMatrixPath,
      startDate,
      lastUpdate,
      status,
      daysSinceUpdate,
      stale,
      artifacts,
    });
  }

  return processes;
}

function splitMarkdownTableRow(line) {
  // Split on unescaped pipe characters
  const trimmed = line.trim();
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let current = '';
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      current += '|';
      i++;
    } else if (inner[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += inner[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function aggregateSkillGaps(root, processes) {
  let matricesParsed = 0;
  let totalRows = 0;
  let strongRows = 0;
  let partialRows = 0;
  let noneRows = 0;
  let otherRows = 0;

  const categoryMap = new Map();
  for (const def of GAP_CATEGORIES) {
    categoryMap.set(def.category, {
      category: def.category,
      processSlugs: new Set(),
      matrixLinks: new Map(),
      noneCount: 0,
      partialCount: 0,
      otherGapCount: 0,
      totalGapRows: 0,
    });
  }

  for (const proc of processes) {
    if (!proc.relMatrixPath) continue;
    const matrixAbs = path.join(root, 'hiring-processes', proc.relMatrixPath);
    if (!exists(matrixAbs)) continue;

    matricesParsed++;
    const content = fs.readFileSync(matrixAbs, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const line of lines) {
      if (!/^\|\s*R-\d+/i.test(line)) continue;
      const cols = splitMarkdownTableRow(line);
      if (cols.length < 6) continue;

      totalRows++;
      const requirement = cols[1] ?? '';
      const matchCell = (cols[4] ?? '').toLowerCase();
      const claimStatus = (cols[5] ?? '').toLowerCase();

      const isStrong = matchCell.startsWith('strong');
      const isPartial = matchCell.startsWith('partial');
      const isNone = matchCell.startsWith('none');

      if (isStrong) strongRows++;
      else if (isPartial) partialRows++;
      else if (isNone) noneRows++;
      else otherRows++;

      const isGap =
        isNone ||
        isPartial ||
        claimStatus.includes('do not claim') ||
        claimStatus.includes('needs confirmation');

      if (!isGap) continue;

      const shortLabel = proc.slug.split('-')[0];
      for (const def of GAP_CATEGORIES) {
        if (!def.regex.test(requirement)) continue;
        const entry = categoryMap.get(def.category);
        entry.processSlugs.add(proc.slug);
        entry.matrixLinks.set(proc.relMatrixPath, shortLabel);
        entry.totalGapRows++;
        if (isNone) entry.noneCount++;
        else if (isPartial) entry.partialCount++;
        else entry.otherGapCount++;
      }
    }
  }

  const topGaps = Array.from(categoryMap.values())
    .filter((entry) => entry.processSlugs.size > 0)
    .map((entry) => ({
      category: entry.category,
      processCount: entry.processSlugs.size,
      noneCount: entry.noneCount,
      partialCount: entry.partialCount,
      otherGapCount: entry.otherGapCount,
      totalGapRows: entry.totalGapRows,
      matrices: Array.from(entry.matrixLinks.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([relPath, label]) => ({ relPath, label })),
    }))
    .sort((a, b) => {
      if (b.processCount !== a.processCount) return b.processCount - a.processCount;
      if (b.totalGapRows !== a.totalGapRows) return b.totalGapRows - a.totalGapRows;
      return a.category.localeCompare(b.category);
    });

  return {
    matricesParsed,
    totalRows,
    strongRows,
    partialRows,
    noneRows,
    otherRows,
    topGaps,
  };
}

function formatArtifacts(artifacts) {
  const flag = (ok) => (ok ? 'Yes' : 'No');
  return `M:${flag(artifacts.matrix)} · Y:${flag(artifacts.resumeYaml)} · P:${flag(artifacts.resumePdf)} · C:${flag(artifacts.coverLetter)}`;
}

function renderMarkdown(data) {
  const lines = [];
  lines.push('## Hiring Pipeline Report');
  lines.push('');
  lines.push(
    `Auto-generated by \`scripts/pipeline-report.mjs\` (\`npm run pipeline\`) as of **${data.asOf}**. Recruiter contacts, personal identifiers, and compensation figures are intentionally excluded because this repository is public.`
  );
  lines.push('');
  lines.push('### Summary');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('|---|---:|');
  lines.push(`| Active processes (\`in-progress/\`) | ${data.summary.inProgressCount} |`);
  lines.push(`| Stale active processes (>14d) | ${data.summary.staleCount} |`);
  lines.push(`| Completed processes (\`completed/\`) | ${data.summary.completedCount} |`);
  lines.push(`| Evidence matrices parsed | ${data.gaps.matricesParsed} |`);
  lines.push(`| Requirement rows parsed | ${data.gaps.totalRows} |`);
  lines.push(
    `| Match distribution (Strong / Partial / None / Other) | ${data.gaps.strongRows} / ${data.gaps.partialRows} / ${data.gaps.noneRows} / ${data.gaps.otherRows} |`
  );
  lines.push('');
  lines.push('### Active Processes (`in-progress/`)');
  lines.push('');
  if (data.inProgress.length === 0) {
    lines.push('No active processes recorded.');
  } else {
    lines.push('| Process | Registered | Last Update | Age | Status | Artifacts |');
    lines.push('|---|---|---|---:|---|---|');
    for (const p of data.inProgress) {
      const age = p.daysSinceUpdate === null ? '—' : `${p.daysSinceUpdate}d`;
      const statusCell = p.stale ? `⚠️ Stale (>14d) — ${escapeCell(p.status)}` : escapeCell(p.status);
      lines.push(
        `| [${escapeCell(p.title)}](${p.relMainPath}) | ${p.startDate ?? '—'} | ${p.lastUpdate ?? '—'} | ${age} | ${statusCell} | ${formatArtifacts(p.artifacts)} |`
      );
    }
  }
  lines.push('');
  lines.push('_Artifacts key: `M` = `job-to-evidence-matrix.md`, `Y` = `resume.yaml`, `P` = PDF resume, `C` = `cover-letter.md`._');
  lines.push('');
  lines.push('### Completed Processes (`completed/`)');
  lines.push('');
  if (data.completed.length === 0) {
    lines.push('No completed processes recorded.');
  } else {
    lines.push('| Process | Start | Last Update | Status | Artifacts |');
    lines.push('|---|---|---|---|---|');
    for (const p of data.completed) {
      lines.push(
        `| [${escapeCell(p.title)}](${p.relMainPath}) | ${p.startDate ?? '—'} | ${p.lastUpdate ?? '—'} | ${escapeCell(p.status)} | ${formatArtifacts(p.artifacts)} |`
      );
    }
  }
  lines.push('');
  lines.push('### Top Recurring Market Gaps');
  lines.push('');
  lines.push(
    'Aggregated across `job-to-evidence-matrix.md` rows where Match is `None` or `Partial` (or Claim status includes `do not claim` or `needs confirmation`), ranked by distinct processes affected.'
  );
  lines.push('');
  if (data.gaps.topGaps.length === 0) {
    lines.push('No recurring gaps detected across parsed matrices.');
  } else {
    lines.push('| Gap Category | Processes | None | Partial | Other | Matrices |');
    lines.push('|---|---:|---:|---:|---:|---|');
    for (const gap of data.gaps.topGaps) {
      const seenLabels = new Map();
      const links = gap.matrices.map(({ relPath, label }) => {
        const count = (seenLabels.get(label) ?? 0) + 1;
        seenLabels.set(label, count);
        const text = count > 1 ? `${label}-${count}` : label;
        return `[${escapeCell(text)}](${relPath})`;
      });
      lines.push(
        `| ${escapeCell(gap.category)} | ${gap.processCount} | ${gap.noneCount} | ${gap.partialCount} | ${gap.otherGapCount} | ${links.join(', ')} |`
      );
    }
  }
  lines.push('');

  return lines.join('\n');
}

function assertPrivacyClean(markdown) {
  for (const check of PRIVACY_CHECKS) {
    if (check.regex.test(markdown)) {
      fail(`Privacy guard blocked output: detected potential ${check.name}`);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!exists(args.root) || !fs.statSync(args.root).isDirectory()) {
    fail(`Root directory does not exist: ${args.root}`);
  }

  const asOfMs = parseIsoUtcMs(args.asOf);
  const inProgress = scanProcessBucket(args.root, 'in-progress', asOfMs);
  const completed = scanProcessBucket(args.root, 'completed', asOfMs).sort((a, b) => {
    const dateA = a.lastUpdate ?? '0000-00-00';
    const dateB = b.lastUpdate ?? '0000-00-00';
    if (dateB !== dateA) return dateB.localeCompare(dateA);
    return a.slug.localeCompare(b.slug);
  });

  const allProcesses = [...inProgress, ...completed];
  const gaps = aggregateSkillGaps(args.root, allProcesses);

  const data = {
    asOf: args.asOf,
    summary: {
      inProgressCount: inProgress.length,
      staleCount: inProgress.filter((p) => p.stale).length,
      completedCount: completed.length,
    },
    inProgress,
    completed,
    gaps,
  };

  const markdown = renderMarkdown(data);
  assertPrivacyClean(markdown);

  if (args.write) {
    const outPath = path.join(args.root, 'hiring-processes', 'PIPELINE.md');
    fs.writeFileSync(outPath, markdown, 'utf8');
  }

  if (args.json) {
    console.log(JSON.stringify(data, null, 2));
  } else if (args.stdout || !args.write) {
    process.stdout.write(markdown);
  } else {
    console.log(
      `Wrote hiring-processes/PIPELINE.md (${data.summary.inProgressCount} in-progress, ${data.summary.staleCount} stale, ${data.summary.completedCount} completed, ${gaps.matricesParsed} matrices parsed, ${gaps.topGaps.length} gap categories)`
    );
  }
}

main();
