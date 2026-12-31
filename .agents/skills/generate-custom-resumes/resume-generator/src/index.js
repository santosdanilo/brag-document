#!/usr/bin/env node

import path from 'path';
import fs from 'fs-extra';
import { fileURLToPath, pathToFileURL } from 'url';
import { loadYAML } from './parser.js';
import { generateResume, generateCoverLetter } from './generator.js';
import { validateBaseResume, validateCustomResume, validateAllResumes } from './validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get project root (five levels up from .agents/skills/generate-custom-resumes/resume-generator/src/)
const projectRoot = path.resolve(__dirname, '../../../../..');

// Default paths
const DEFAULT_BASE = path.join(projectRoot, 'resumes', 'resume-base.yaml');

/**
 * Parse command line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    base: DEFAULT_BASE,
    custom: null,
    output: null,
    coverLetter: null,
    coverLetterOutput: null,
    all: false,
    validate: false,
    validateAll: false,
    verifyPdf: false,
    maxPages: 2,
    json: false,
    strict: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (arg === '--base' || arg === '-b') {
      const basePath = args[++i];
      options.base = path.isAbsolute(basePath) ? basePath : path.join(projectRoot, basePath);
    } else if (arg === '--custom' || arg === '-c') {
      const customPath = args[++i];
      options.custom = path.isAbsolute(customPath) ? customPath : path.join(projectRoot, customPath);
    } else if (arg === '--output' || arg === '-o') {
      const outputPath = args[++i];
      options.output = path.isAbsolute(outputPath) ? outputPath : path.join(projectRoot, outputPath);
    } else if (arg === '--cover-letter' || arg === '-l') {
      const clPath = args[++i];
      options.coverLetter = path.isAbsolute(clPath) ? clPath : path.join(projectRoot, clPath);
    } else if (arg === '--cover-letter-output') {
      const clOutputPath = args[++i];
      options.coverLetterOutput = path.isAbsolute(clOutputPath) ? clOutputPath : path.join(projectRoot, clOutputPath);
    } else if (arg === '--all' || arg === '-a') {
      options.all = true;
    } else if (arg === '--validate') {
      options.validate = true;
    } else if (arg === '--validate-all') {
      options.validateAll = true;
    } else if (arg === '--verify-pdf') {
      options.verifyPdf = true;
    } else if (arg === '--max-pages') {
      const raw = args[++i];
      const parsed = Number.parseInt(raw, 10);
      if (!Number.isInteger(parsed) || parsed < 1 || String(parsed) !== String(raw)) {
        throw new Error(`Invalid --max-pages value "${raw}" (must be a positive integer)`);
      }
      options.maxPages = parsed;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--strict') {
      options.strict = true;
    }
  }

  return options;
}

/**
 * Print help message
 */
function printHelp() {
  console.log(`
Resume PDF Generator

Usage:
  node src/index.js [options]

Options:
  -b, --base <path>              Path to base resume YAML (default: resumes/resume-base.yaml)
  -c, --custom <path>            Path to customization YAML (optional)
  -o, --output <path>            Path to output resume PDF file
  -l, --cover-letter <path>      Path to cover letter markdown file (optional)
      --cover-letter-output <p>  Path to output cover letter PDF (default: cover-letter.pdf next to --output)
  -a, --all                      Generate PDFs for all processes in hiring-processes/in-progress/
      --validate                 Validate base (and optional --custom) YAML without launching Chromium
      --validate-all             Validate all resume.yaml files across the repository
      --verify-pdf               Verify page count and ATS text extractability after PDF generation
      --max-pages <n>            Maximum allowed pages when verifying PDFs (default: 2)
      --strict                   Fail generation if validation errors or unknown IDs are found
      --json                     Output machine-readable JSON for --validate / --validate-all
  -h, --help                     Show this help message

Examples:
  # Validate all resumes in the repository
  node src/index.js --validate-all

  # Validate base + custom resume as JSON
  node src/index.js --validate -c hiring-processes/in-progress/company-role/resume.yaml --json

  # Generate and verify a single resume with customization
  node src/index.js \\
    -c hiring-processes/in-progress/company-role/resume.yaml \\
    -o hiring-processes/in-progress/company-role/resume.pdf \\
    --verify-pdf --max-pages 2

  # Generate resume + cover letter
  node src/index.js \\
    -c hiring-processes/in-progress/company-role/resume.yaml \\
    -o hiring-processes/in-progress/company-role/resume.pdf \\
    -l hiring-processes/in-progress/company-role/cover-letter.md

  # Generate base resume only
  node src/index.js -o resumes/resume-2025.pdf

  # Generate all resumes (and cover letters if cover-letter.md exists) for in-progress processes
  node src/index.js --all
`);
}

function printValidationSummary(report, asJson) {
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`Checked ${report.filesChecked} resume file(s).`);

  if (report.warnings.length > 0) {
    console.log(`\n⚠️  Warnings (${report.warnings.length}):`);
    for (const warning of report.warnings) {
      console.log(`  - ${warning}`);
    }
  }

  if (report.errors.length > 0) {
    console.error(`\n❌ Errors (${report.errors.length}):`);
    for (const error of report.errors) {
      console.error(`  - ${error}`);
    }
  } else {
    console.log('\n✅ Validation passed with 0 errors.');
  }
}

/**
 * Find all hiring process directories with resume.yaml files
 */
async function findAllProcesses() {
  const processesDir = path.join(projectRoot, 'hiring-processes', 'in-progress');
  const processes = [];

  if (!fs.existsSync(processesDir)) {
    return processes;
  }

  const entries = await fs.readdir(processesDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const dirPath = path.join(processesDir, entry.name);
      const resumePath = path.join(dirPath, 'resume.yaml');
      if (fs.existsSync(resumePath)) {
        const defaultPdfPath = path.join(dirPath, 'resume.pdf');
        let outputPath = defaultPdfPath;

        if (!fs.existsSync(defaultPdfPath)) {
          const dirFiles = await fs.readdir(dirPath);
          const customPdf = dirFiles
            .filter(file => file.endsWith('-resume.pdf'))
            .sort()[0];
          if (customPdf) {
            outputPath = path.join(dirPath, customPdf);
          }
        }

        const coverLetterPath = path.join(dirPath, 'cover-letter.md');
        processes.push({
          name: entry.name,
          customPath: resumePath,
          outputPath,
          coverLetterPath: fs.existsSync(coverLetterPath) ? coverLetterPath : null,
          coverLetterOutputPath: path.join(dirPath, 'cover-letter.pdf'),
        });
      }
    }
  }

  return processes;
}

/**
 * Main function
 */
async function main() {
  try {
    const options = parseArgs();

    if (options.validateAll) {
      const report = validateAllResumes(projectRoot);
      printValidationSummary(report, options.json);
      if (!report.valid) {
        process.exit(1);
      }
      return;
    }

    if (options.validate) {
      const results = [];
      const allErrors = [];
      const allWarnings = [];
      const baseLabel = path.relative(projectRoot, options.base) || options.base;

      let baseData = null;
      if (!fs.existsSync(options.base)) {
        const error = `${baseLabel}: base resume file not found`;
        results.push({ file: baseLabel, type: 'base', valid: false, errors: [error], warnings: [] });
        allErrors.push(error);
      } else {
        baseData = loadYAML(options.base);
        const baseResult = validateBaseResume(baseData);
        const prefixedErrors = baseResult.errors.map(e => `${baseLabel}: ${e}`);
        const prefixedWarnings = baseResult.warnings.map(w => `${baseLabel}: ${w}`);
        results.push({
          file: baseLabel,
          type: 'base',
          valid: baseResult.valid,
          errors: prefixedErrors,
          warnings: prefixedWarnings,
        });
        allErrors.push(...prefixedErrors);
        allWarnings.push(...prefixedWarnings);
      }

      if (options.custom) {
        const customLabel = path.relative(projectRoot, options.custom) || options.custom;
        if (!fs.existsSync(options.custom)) {
          const error = `${customLabel}: custom resume file not found`;
          results.push({ file: customLabel, type: 'custom', valid: false, errors: [error], warnings: [] });
          allErrors.push(error);
        } else {
          const customData = loadYAML(options.custom);
          const customResult = validateCustomResume(baseData, customData, customLabel);
          results.push({
            file: customLabel,
            type: 'custom',
            valid: customResult.valid,
            errors: customResult.errors,
            warnings: customResult.warnings,
          });
          allErrors.push(...customResult.errors);
          allWarnings.push(...customResult.warnings);
        }
      }

      const report = {
        valid: allErrors.length === 0,
        filesChecked: results.length,
        errors: allErrors,
        warnings: allWarnings,
        results,
      };
      printValidationSummary(report, options.json);
      if (!report.valid) {
        process.exit(1);
      }
      return;
    }

    const genOptions = {
      verifyPdf: options.verifyPdf,
      maxPages: options.maxPages,
      strict: options.strict,
    };

    if (options.all) {
      // Generate all resumes (and cover letters when available)
      const processes = await findAllProcesses();

      if (processes.length === 0) {
        console.log('No processes found with resume.yaml files');
        return;
      }

      console.log(`Found ${processes.length} process(es) to generate:\n`);

      for (const proc of processes) {
        console.log(`Generating resume for: ${proc.name}`);
        await generateResume(options.base, proc.customPath, proc.outputPath, genOptions);

        if (proc.coverLetterPath) {
          console.log(`Generating cover letter for: ${proc.name}`);
          await generateCoverLetter(options.base, proc.customPath, proc.coverLetterPath, proc.coverLetterOutputPath);
        }
      }

      console.log(`\n✅ Generated ${processes.length} resume(s)`);
    } else {
      // Generate single resume
      if (!options.output) {
        console.error('❌ Error: --output is required (or use --all, --validate, or --validate-all)');
        printHelp();
        process.exit(1);
      }

      await generateResume(options.base, options.custom, options.output, genOptions);

      // Generate cover letter if provided
      if (options.coverLetter) {
        const coverLetterOutput = options.coverLetterOutput
          || path.join(path.dirname(options.output), 'cover-letter.pdf');
        await generateCoverLetter(options.base, options.custom, options.coverLetter, coverLetterOutput);
      }
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
