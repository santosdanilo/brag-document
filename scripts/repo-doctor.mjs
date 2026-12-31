#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const SKIP_DIRS = new Set(['node_modules', '.git']);
const ALLOWED_ROOT_MD = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md']);
const AUX_PROCESS_FILES = new Set([
  'job-description.md',
  'job-to-evidence-matrix.md',
  'cover-letter.md',
  'recruiter-response.md',
  'screening-answers.md',
  'application-email.md',
  'angela-follow-up-response.md',
]);

const PLACEHOLDER_PATTERNS = [
  { name: '[Project Name]', regex: /\[Project Name\]/i },
  { name: '[Another Project]', regex: /\[Another Project\]/i },
  { name: '[Your Primary', regex: /\[Your Primary/i },
  { name: '[Secondary Stack]', regex: /\[Secondary Stack\]/i },
  { name: '[your role]', regex: /\[your role\]/i },
  { name: '[X] years', regex: /\[X\] years/i },
  { name: '[company]', regex: /\[company\]/i },
  { name: 'Example | LeetCode', regex: /Example\s*\|\s*LeetCode/i },
];

const LOCAL_PATH_PATTERNS = [
  { kind: 'unix-home-path', regex: /\/home\/[a-zA-Z0-9_-]+\// },
  { kind: 'macos-users-path', regex: /\/Users\/[a-zA-Z0-9_-]+\// },
  { kind: 'windows-users-path', regex: /C:\\Users\\[a-zA-Z0-9_-]+\\/i },
];

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    json: false,
    strict: false,
    asOf: formatLocalDate(new Date()),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      args.json = true;
    } else if (arg === '--strict') {
      args.strict = true;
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
        'Usage: node scripts/repo-doctor.mjs [--root <dir>] [--json] [--strict] [--as-of YYYY-MM-DD]'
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
  process.exit(2);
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

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function exists(targetPath) {
  try {
    fs.accessSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function readTextIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function walkFiles(dir, predicate, results = []) {
  if (!exists(dir)) return results;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, predicate, results);
    } else if (entry.isFile() && predicate(fullPath, entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripInlineCode(line) {
  // Replace backtick spans (`...`, ``...``, etc.) with spaces to preserve line structure
  let result = '';
  let i = 0;
  while (i < line.length) {
    if (line[i] === '`') {
      let tickLen = 0;
      while (i + tickLen < line.length && line[i + tickLen] === '`') {
        tickLen++;
      }
      const closer = '`'.repeat(tickLen);
      const end = line.indexOf(closer, i + tickLen);
      if (end !== -1) {
        result += ' '.repeat(end + tickLen - i);
        i = end + tickLen;
        continue;
      }
      result += closer;
      i += tickLen;
    } else {
      result += line[i];
      i++;
    }
  }
  return result;
}

function stripHtmlCommentsPreserveLines(content) {
  return content.replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\n]/g, ' '));
}

function iterNonFenceLines(content) {
  const lines = content.split(/\r?\n/);
  const out = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (!inFence && fenceMatch) {
      inFence = true;
      fenceChar = fenceMatch[1][0];
      fenceLen = fenceMatch[1].length;
      continue;
    }
    if (inFence) {
      const closeRegex = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRegex.test(line)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }
    out.push({ lineNumber: i + 1, text: line });
  }
  return out;
}

function extractMarkdownLinks(line) {
  const cleaned = stripInlineCode(line);
  const targets = [];
  let i = 0;

  while (i < cleaned.length) {
    const openBracket = cleaned.indexOf('[', i);
    if (openBracket === -1) break;
    const closeBracket = cleaned.indexOf('](', openBracket + 1);
    if (closeBracket === -1) break;

    // Make sure there is no unclosed '[' between openBracket and closeBracket
    const inner = cleaned.slice(openBracket + 1, closeBracket);
    if (inner.includes('[')) {
      i = openBracket + 1;
      continue;
    }

    // Parse balanced parentheses starting at closeBracket + 2
    let pos = closeBracket + 2;
    let depth = 1;
    let inAngle = false;
    while (pos < cleaned.length && depth > 0) {
      const ch = cleaned[pos];
      if (pos === closeBracket + 2 && ch === '<') {
        inAngle = true;
      } else if (inAngle && ch === '>') {
        inAngle = false;
      } else if (!inAngle && ch === '(') {
        depth++;
      } else if (!inAngle && ch === ')') {
        depth--;
      }
      pos++;
    }

    if (depth === 0) {
      let raw = cleaned.slice(closeBracket + 2, pos - 1).trim();
      // Strip optional title ("title" or 'title')
      const titleMatch = /^(<[^>]+>|\S+)\s+(?:"[^"]*"|'[^']*')\s*$/.exec(raw);
      if (titleMatch) raw = titleMatch[1];
      if (raw.startsWith('<') && raw.endsWith('>')) {
        raw = raw.slice(1, -1).trim();
      }
      targets.push(raw);
      i = pos;
    } else {
      i = closeBracket + 2;
    }
  }

  return targets;
}

function checkBrokenLinks(root, mdFiles) {
  const items = [];
  for (const filePath of mdFiles) {
    const content = readTextIfExists(filePath);
    if (content === null) continue;
    const relFile = toPosix(path.relative(root, filePath));
    const lines = iterNonFenceLines(stripHtmlCommentsPreserveLines(content));

    for (const { lineNumber, text } of lines) {
      const targets = extractMarkdownLinks(text);
      for (const rawTarget of targets) {
        if (!rawTarget) continue;
        if (/^(https?:|mailto:|tel:|data:|ftp:)/i.test(rawTarget)) continue;
        if (rawTarget.startsWith('#')) continue;
        if (rawTarget.includes('{') || rawTarget.includes('}')) continue;
        if (rawTarget.startsWith('/')) continue;

        const withoutFragment = rawTarget.split('#')[0].split('?')[0];
        if (!withoutFragment) continue;

        let decoded;
        try {
          decoded = decodeURIComponent(withoutFragment);
        } catch {
          decoded = withoutFragment;
        }

        const resolvedAbs = path.resolve(path.dirname(filePath), decoded);
        if (!exists(resolvedAbs)) {
          items.push({
            file: relFile,
            line: lineNumber,
            target: rawTarget,
            resolved: toPosix(path.relative(root, resolvedAbs)),
          });
        }
      }
    }
  }

  return { count: items.length, items };
}

function checkPlaceholderLeaks(root) {
  const items = [];
  const targets = ['source-of-truth', 'interview-preparation'];

  for (const sub of targets) {
    const dir = path.join(root, sub);
    const files = walkFiles(dir, (_full, name) => name.endsWith('.md'));
    for (const filePath of files) {
      const raw = readTextIfExists(filePath);
      if (raw === null) continue;
      const content = stripHtmlCommentsPreserveLines(raw);
      const relFile = toPosix(path.relative(root, filePath));
      const lines = content.split(/\r?\n/);

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const matched = [];
        for (const p of PLACEHOLDER_PATTERNS) {
          if (p.regex.test(line)) matched.push(p.name);
        }
        if (matched.length > 0) {
          items.push({
            file: relFile,
            line: i + 1,
            matches: matched,
          });
        }
      }
    }
  }

  return { count: items.length, items };
}

function checkLocalPathLeaks(root, mdFiles) {
  const items = [];
  for (const filePath of mdFiles) {
    const content = readTextIfExists(filePath);
    if (content === null) continue;
    const relFile = toPosix(path.relative(root, filePath));
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const pattern of LOCAL_PATH_PATTERNS) {
        if (pattern.regex.test(line)) {
          items.push({
            file: relFile,
            line: i + 1,
            kind: pattern.kind,
          });
        }
      }
    }
  }

  return { count: items.length, items };
}

function checkRootOrphanDocs(root) {
  const items = [];
  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return { count: 0, items: [] };
  }

  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.md') && !ALLOWED_ROOT_MD.has(entry.name)) {
      items.push(entry.name);
    }
  }
  items.sort((a, b) => a.localeCompare(b));
  return { count: items.length, items };
}

function listSkills(root, relDir) {
  const dir = path.join(root, relDir);
  if (!exists(dir)) return [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const names = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (exists(path.join(dir, entry.name, 'SKILL.md'))) {
      names.push(entry.name);
    }
  }
  names.sort((a, b) => a.localeCompare(b));
  return names;
}

function checkSkillPortability(root) {
  const agentsSkillNames = listSkills(root, path.join('.agents', 'skills'));
  const opencodeSkillNames = listSkills(root, path.join('.opencode', 'skills'));
  const agentsSkills = agentsSkillNames.length;
  const opencodeSkills = opencodeSkillNames.length;
  const totalSkills = agentsSkills + opencodeSkills;
  const portablePercent =
    totalSkills === 0 ? 100 : Math.round((agentsSkills / totalSkills) * 1000) / 10;
  const hasClaudeMd = exists(path.join(root, 'CLAUDE.md'));

  return {
    agentsSkills,
    opencodeSkills,
    totalSkills,
    portablePercent,
    hasClaudeMd,
    agentsSkillNames,
    opencodeSkillNames,
  };
}

function checkCanonicalDrift(root, skillPortability) {
  const ledgerText = readTextIfExists(path.join(root, 'source-of-truth', 'evidence-ledger.md')) ?? '';
  const e021Line = ledgerText.split(/\r?\n/).find((line) => /\|\s*E-021\s*\|/.test(line)) ?? '';
  const ledgerE021Has8Plus = /8\+\s*years/i.test(e021Line);

  const profileText =
    readTextIfExists(path.join(root, 'source-of-truth', 'personal-professional-profile.md')) ?? '';
  const profileYearsMismatch =
    ledgerE021Has8Plus && /\b(seven years|7\+\s*years)\b/i.test(profileText);

  const baseResumeText = readTextIfExists(path.join(root, 'resumes', 'resume-base.yaml')) ?? '';
  const baseResumeYearsMismatch = ledgerE021Has8Plus && /\b7\+\s*years\b/i.test(baseResumeText);

  const readmeText = readTextIfExists(path.join(root, 'README.md')) ?? '';
  const readmeCursorRef = readmeText.includes('.cursor/');

  const agentsText = readTextIfExists(path.join(root, 'AGENTS.md')) ?? '';
  const agentsCursorHeading = /Cursor-specific/i.test(agentsText);

  const missingClaudeMd = !skillPortability.hasClaudeMd;

  const allSkillNames = Array.from(
    new Set([...skillPortability.agentsSkillNames, ...skillPortability.opencodeSkillNames])
  ).sort((a, b) => a.localeCompare(b));
  const agentsMissingSkills = allSkillNames.filter((name) => !agentsText.includes(name));

  const checks = {
    profileYearsMismatch,
    baseResumeYearsMismatch,
    readmeCursorRef,
    agentsCursorHeading,
    missingClaudeMd,
    agentsMissingSkills,
  };

  const items = [];
  if (profileYearsMismatch) {
    items.push(
      'source-of-truth/personal-professional-profile.md says seven/7+ years while evidence-ledger.md E-021 says 8+ years'
    );
  }
  if (baseResumeYearsMismatch) {
    items.push(
      'resumes/resume-base.yaml says 7+ years while evidence-ledger.md E-021 says 8+ years'
    );
  }
  if (readmeCursorRef) {
    items.push('README.md still references .cursor/');
  }
  if (agentsCursorHeading) {
    items.push('AGENTS.md still contains "Cursor-specific"');
  }
  if (missingClaudeMd) {
    items.push('CLAUDE.md is missing at repository root');
  }
  if (agentsMissingSkills.length > 0) {
    items.push(`AGENTS.md is missing skill references: ${agentsMissingSkills.join(', ')}`);
  }

  return {
    count: items.length,
    checks,
    items,
  };
}

function collectResumeYamls(root) {
  const files = [];

  const basePath = path.join(root, 'resumes', 'resume-base.yaml');
  if (exists(basePath)) files.push(toPosix(path.relative(root, basePath)));

  const resumesDir = path.join(root, 'resumes');
  if (exists(resumesDir)) {
    for (const entry of fs.readdirSync(resumesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(resumesDir, entry.name, 'resume.yaml');
      if (exists(candidate)) files.push(toPosix(path.relative(root, candidate)));
    }
  }

  for (const bucket of ['in-progress', 'completed']) {
    const bucketDir = path.join(root, 'hiring-processes', bucket);
    if (!exists(bucketDir)) continue;
    for (const entry of fs.readdirSync(bucketDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(bucketDir, entry.name, 'resume.yaml');
      if (exists(candidate)) files.push(toPosix(path.relative(root, candidate)));
    }
  }

  files.sort((a, b) => a.localeCompare(b));
  return files;
}

function checkResumeValidation(root) {
  const files = collectResumeYamls(root);
  const genDir = path.join(root, '.agents', 'skills', 'generate-custom-resumes', 'resume-generator');
  const hasValidator = exists(path.join(genDir, 'src', 'validator.js'));

  let hasRealTests = false;
  const pkgRaw = readTextIfExists(path.join(genDir, 'package.json'));
  if (pkgRaw) {
    try {
      const pkg = JSON.parse(pkgRaw);
      const testScript = pkg?.scripts?.test;
      hasRealTests =
        typeof testScript === 'string' &&
        testScript.trim().length > 0 &&
        !testScript.includes('--help');
    } catch {
      hasRealTests = false;
    }
  }

  const hasCi = exists(path.join(root, '.github', 'workflows', 'ci.yml'));

  return {
    count: files.length,
    files,
    hasValidator,
    hasRealTests,
    hasCi,
  };
}

function listProcessDirs(root, bucket) {
  const dir = path.join(root, 'hiring-processes', bucket);
  if (!exists(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function findProcessMainMd(processDir, slug) {
  const expected = path.join(processDir, `${slug}.md`);
  if (exists(expected)) return expected;
  const mdFiles = fs
    .readdirSync(processDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md') && !AUX_PROCESS_FILES.has(e.name))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));
  return mdFiles.length > 0 ? path.join(processDir, mdFiles[0]) : null;
}

function parseLastUpdateDate(markdown) {
  const match = /^(?:-\s+)?\*\*Last [Uu]pdate:\*\*\s*(\d{4}-\d{2}-\d{2})/m.exec(markdown);
  return match ? match[1] : null;
}

function checkPipelineObservability(root, asOf) {
  const inProgressDirs = listProcessDirs(root, 'in-progress');
  const completedDirs = listProcessDirs(root, 'completed');
  const asOfMs = parseIsoUtcMs(asOf);

  const staleInProgress = [];
  for (const slug of inProgressDirs) {
    const dir = path.join(root, 'hiring-processes', 'in-progress', slug);
    const mainMd = findProcessMainMd(dir, slug);
    if (!mainMd) continue;
    const text = readTextIfExists(mainMd) ?? '';
    const lastUpdate = parseLastUpdateDate(text);
    if (!lastUpdate) continue;
    const lastMs = parseIsoUtcMs(lastUpdate);
    if (lastMs === null || asOfMs === null) continue;
    const daysSinceUpdate = Math.floor((asOfMs - lastMs) / 86_400_000);
    if (daysSinceUpdate > 14) {
      staleInProgress.push({ slug, lastUpdate, daysSinceUpdate });
    }
  }

  const hasPipelineIndex = exists(path.join(root, 'hiring-processes', 'PIPELINE.md'));
  const matrixTemplate =
    readTextIfExists(path.join(root, 'hiring-processes', '_templates', 'job-to-evidence-matrix.md')) ??
    '';
  const hasFitScoreGate = /fit score/i.test(matrixTemplate);

  return {
    asOf,
    inProgressCount: inProgressDirs.length,
    completedCount: completedDirs.length,
    hasPipelineIndex,
    staleInProgressCount: staleInProgress.length,
    staleInProgress,
    hasFitScoreGate,
  };
}

function checkHygiene(root) {
  const gitattributes = readTextIfExists(path.join(root, '.gitattributes')) ?? '';
  const hasMp4LfsRule = gitattributes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .some((line) => line && !line.startsWith('#') && /\*\.mp4\b/i.test(line) && /\bfilter=lfs\b/i.test(line));

  const hasFeedbackLog = exists(path.join(root, 'source-of-truth', 'feedback-and-praise.md'));

  const bragDir = path.join(root, 'brag-logs');
  let hasBragLog = false;
  if (exists(bragDir)) {
    const mdFiles = walkFiles(bragDir, (_full, name) => name.endsWith('.md'));
    hasBragLog = mdFiles.some((f) => !/^(README|template|_template)\.md$/i.test(path.basename(f)));
  }

  return {
    hasMp4LfsRule,
    hasFeedbackLog,
    hasBragLog,
  };
}

function computeScore(metrics) {
  const brokenLinksPts = Math.max(0, 10 - 2 * metrics.brokenLinks.count);
  const placeholdersPts = Math.max(0, 10 - 2 * metrics.placeholderLeaks.count);
  const localPathsPts = Math.max(0, 10 - 5 * metrics.localPathLeaks.count);
  const rootOrphansPts = Math.max(0, 5 - 5 * metrics.rootOrphanDocs.count);

  const canonicalTotalChecks = 6;
  const canonicalPts = Math.max(
    0,
    Math.round(15 * (1 - metrics.canonicalDrift.count / canonicalTotalChecks) * 10) / 10
  );

  const skillPortablePts =
    Math.round(10 * (metrics.skillPortability.portablePercent / 100) * 10) / 10 +
    (metrics.skillPortability.hasClaudeMd ? 5 : 0);

  const validationCiPts =
    (metrics.resumeValidation.hasValidator ? 5 : 0) +
    (metrics.resumeValidation.hasRealTests ? 5 : 0) +
    (metrics.resumeValidation.hasCi ? 5 : 0);

  const pipelinePts =
    (metrics.pipelineObservability.hasPipelineIndex ? 5 : 0) +
    (metrics.pipelineObservability.hasFitScoreGate ? 5 : 0);

  const hygienePts =
    (metrics.hygiene.hasBragLog ? 4 : 0) +
    (metrics.hygiene.hasFeedbackLog ? 3 : 0) +
    (metrics.hygiene.hasMp4LfsRule ? 3 : 0);

  const scoreBreakdown = {
    brokenLinks: { score: brokenLinksPts, max: 10 },
    placeholders: { score: placeholdersPts, max: 10 },
    localPaths: { score: localPathsPts, max: 10 },
    rootOrphans: { score: rootOrphansPts, max: 5 },
    canonicalConsistency: { score: canonicalPts, max: 15 },
    skillPortability: { score: Math.round(skillPortablePts * 10) / 10, max: 15 },
    validationAndCi: { score: validationCiPts, max: 15 },
    pipelineObservability: { score: pipelinePts, max: 10 },
    hygiene: { score: hygienePts, max: 10 },
  };

  const total = Object.values(scoreBreakdown).reduce((sum, item) => sum + item.score, 0);
  const healthScore = Math.round(total * 10) / 10;

  return { healthScore, scoreBreakdown };
}

function renderTextReport(report) {
  const lines = [];
  lines.push(`Repository Health Score: ${report.healthScore}/100 (as of ${report.pipelineObservability.asOf})`);
  lines.push('');
  lines.push('Score Breakdown:');
  for (const [key, val] of Object.entries(report.scoreBreakdown)) {
    lines.push(`  - ${key}: ${val.score}/${val.max}`);
  }
  lines.push('');
  lines.push('Hard Checks:');
  lines.push(`  - Broken links: ${report.brokenLinks.count}`);
  for (const item of report.brokenLinks.items) {
    lines.push(`      ${item.file}:${item.line} -> ${item.target}`);
  }
  lines.push(`  - Placeholder leaks: ${report.placeholderLeaks.count}`);
  for (const item of report.placeholderLeaks.items) {
    lines.push(`      ${item.file}:${item.line} (${item.matches.join(', ')})`);
  }
  lines.push(`  - Local path leaks: ${report.localPathLeaks.count}`);
  for (const item of report.localPathLeaks.items) {
    lines.push(`      ${item.file}:${item.line} (${item.kind})`);
  }
  lines.push(`  - Root orphan docs: ${report.rootOrphanDocs.count}`);
  for (const item of report.rootOrphanDocs.items) {
    lines.push(`      ${item}`);
  }
  lines.push(`  - Canonical drift checks failing: ${report.canonicalDrift.count}`);
  for (const item of report.canonicalDrift.items) {
    lines.push(`      ${item}`);
  }
  lines.push('');
  lines.push('Portability, Validation & Observability:');
  lines.push(
    `  - Skills: ${report.skillPortability.agentsSkills} in .agents/skills, ${report.skillPortability.opencodeSkills} in .opencode/skills (${report.skillPortability.portablePercent}% portable), CLAUDE.md=${report.skillPortability.hasClaudeMd}`
  );
  lines.push(
    `  - Resumes: ${report.resumeValidation.count} YAML files, validator=${report.resumeValidation.hasValidator}, realTests=${report.resumeValidation.hasRealTests}, ci=${report.resumeValidation.hasCi}`
  );
  lines.push(
    `  - Pipeline: ${report.pipelineObservability.inProgressCount} in-progress, ${report.pipelineObservability.completedCount} completed, PIPELINE.md=${report.pipelineObservability.hasPipelineIndex}, fitScoreGate=${report.pipelineObservability.hasFitScoreGate}`
  );
  if (report.pipelineObservability.staleInProgressCount > 0) {
    lines.push(
      `  - Warnings: ${report.pipelineObservability.staleInProgressCount} stale in-progress process(es) (>14d):`
    );
    for (const s of report.pipelineObservability.staleInProgress) {
      lines.push(`      ${s.slug} (last update ${s.lastUpdate}, ${s.daysSinceUpdate}d ago)`);
    }
  }
  lines.push(
    `  - Hygiene: mp4LfsRule=${report.hygiene.hasMp4LfsRule}, feedbackLog=${report.hygiene.hasFeedbackLog}, bragLog=${report.hygiene.hasBragLog}`
  );
  lines.push('');
  lines.push(
    report.hardErrorCount === 0
      ? 'Status: PASS (0 hard errors)'
      : `Status: FAIL (${report.hardErrorCount} hard error(s))`
  );
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!exists(args.root) || !fs.statSync(args.root).isDirectory()) {
    fail(`Root directory does not exist: ${args.root}`);
  }

  const mdFiles = walkFiles(args.root, (_full, name) => name.endsWith('.md'));
  const brokenLinks = checkBrokenLinks(args.root, mdFiles);
  const placeholderLeaks = checkPlaceholderLeaks(args.root);
  const localPathLeaks = checkLocalPathLeaks(args.root, mdFiles);
  const rootOrphanDocs = checkRootOrphanDocs(args.root);
  const skillPortability = checkSkillPortability(args.root);
  const canonicalDrift = checkCanonicalDrift(args.root, skillPortability);
  const resumeValidation = checkResumeValidation(args.root);
  const pipelineObservability = checkPipelineObservability(args.root, args.asOf);
  const hygiene = checkHygiene(args.root);

  const hardErrorCount =
    brokenLinks.count +
    placeholderLeaks.count +
    localPathLeaks.count +
    rootOrphanDocs.count +
    canonicalDrift.count;

  const metrics = {
    brokenLinks,
    placeholderLeaks,
    localPathLeaks,
    rootOrphanDocs,
    canonicalDrift,
    skillPortability,
    resumeValidation,
    pipelineObservability,
    hygiene,
  };

  const { healthScore, scoreBreakdown } = computeScore(metrics);
  const report = {
    asOf: args.asOf,
    healthScore,
    scoreBreakdown,
    hardErrorCount,
    ...metrics,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(renderTextReport(report));
  }

  if (args.strict && hardErrorCount > 0) {
    process.exit(1);
  }
}

main();
