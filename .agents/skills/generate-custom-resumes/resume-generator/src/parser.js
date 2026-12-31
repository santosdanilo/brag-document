import yaml from 'js-yaml';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Load and parse a YAML file
 * @param {string} filePath - Path to the YAML file
 * @returns {Object} Parsed YAML data
 */
export function loadYAML(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return yaml.load(content);
  } catch (error) {
    throw new Error(`Failed to load YAML file ${filePath}: ${error.message}`);
  }
}

/**
 * Deep merge two objects, with custom handling for experiences array
 * @param {Object} base - Base resume data
 * @param {Object} custom - Custom resume data (overrides)
 * @param {Object} [options] - Merge options
 * @param {boolean} [options.strict=false] - Throw when custom experience/role IDs are missing from base (unless allowNew: true)
 * @returns {Object} Merged resume data
 */
export function mergeResumes(base, custom, { strict = false } = {}) {
  if (!custom) {
    return base;
  }

  const merged = { ...base };

  // Override top-level fields if present in custom
  if (custom.title) merged.title = custom.title;
  if (custom.introduction) merged.introduction = custom.introduction;
  if (custom.links) merged.links = { ...base.links, ...custom.links };
  if (custom.education) merged.education = custom.education;

  // Optional projects override
  if (custom.projects !== undefined) {
    if (custom.projects === null) {
      delete merged.projects;
    } else {
      merged.projects = custom.projects;
    }
  }

  // Merge skills; setting a key to null or "" omits it from merged skills
  if (custom.skills) {
    const mergedSkills = { ...(base.skills || {}) };
    for (const [key, value] of Object.entries(custom.skills)) {
      if (value === null || value === '' || (typeof value === 'string' && value.trim() === '')) {
        delete mergedSkills[key];
      } else if (value !== undefined) {
        mergedSkills[key] = value;
      }
    }
    merged.skills = mergedSkills;
  }

  // Merge experiences with id-based matching
  if (custom.experiences) {
    merged.experiences = mergeExperiences(base.experiences || [], custom.experiences, { strict });
  } else if (Array.isArray(base.experiences)) {
    merged.experiences = [...base.experiences];
  }

  // Exclude specific experiences by company ID
  if (Array.isArray(custom.excludeExperiences) && custom.excludeExperiences.length > 0) {
    const excluded = new Set(custom.excludeExperiences);
    merged.experiences = (merged.experiences || []).filter(exp => !excluded.has(exp.id));
  }

  return merged;
}

/**
 * Merge experiences arrays by matching company id and role id
 * @param {Array} baseExperiences - Base experiences array
 * @param {Array} customExperiences - Custom experiences array
 * @param {Object} [options] - Merge options
 * @param {boolean} [options.strict=false] - Throw on unknown company/role IDs unless allowNew: true
 * @returns {Array} Merged experiences array
 */
function mergeExperiences(baseExperiences, customExperiences, { strict = false } = {}) {
  const merged = [...baseExperiences];

  // Create a map of base experiences by company id for quick lookup
  const baseMap = new Map();
  baseExperiences.forEach(exp => {
    if (exp.id) {
      baseMap.set(exp.id, exp);
    }
  });

  // Process each custom experience
  customExperiences.forEach(customExp => {
    if (!customExp.id) {
      if (strict) {
        throw new Error(`Custom experience missing required "id"${customExp.company ? ` (${customExp.company})` : ''}`);
      }
      console.warn('Custom experience missing id, skipping:', customExp.company);
      return;
    }

    const baseExp = baseMap.get(customExp.id);

    if (baseExp) {
      // Company exists in base, merge it
      const mergedExp = mergeCompanyExperience(baseExp, customExp, { strict });
      const index = merged.findIndex(e => e.id === customExp.id);
      merged[index] = mergedExp;
    } else if (customExp.allowNew === true || !strict) {
      // Intentionally new company (or non-strict backward-compatible mode)
      const { allowNew, ...cleanExp } = customExp;
      if (Array.isArray(cleanExp.roles)) {
        cleanExp.roles = cleanExp.roles.map(role => {
          const { allowNew: roleAllowNew, ...cleanRole } = role;
          return cleanRole;
        });
      }
      merged.push(cleanExp);
    } else {
      throw new Error(
        `Unknown custom experience id "${customExp.id}" (not found in base resume; set allowNew: true if intentional)`
      );
    }
  });

  return merged;
}

/**
 * Merge a single company experience
 * @param {Object} baseExp - Base company experience
 * @param {Object} customExp - Custom company experience
 * @param {Object} [options] - Merge options
 * @param {boolean} [options.strict=false] - Throw on unknown role IDs unless allowNew: true
 * @returns {Object} Merged company experience
 */
function mergeCompanyExperience(baseExp, customExp, { strict = false } = {}) {
  const merged = { ...baseExp };

  // Override company-level fields
  if (customExp.company) merged.company = customExp.company;
  if (customExp.keySkills) merged.keySkills = customExp.keySkills;

  // Merge roles with id-based matching
  if (customExp.roles) {
    merged.roles = mergeRoles(baseExp.roles || [], customExp.roles, baseExp.id, { strict });
  }

  return merged;
}

/**
 * Merge roles arrays by matching role id
 * @param {Array} baseRoles - Base roles array
 * @param {Array} customRoles - Custom roles array
 * @param {string} companyId - Parent company id for error messages
 * @param {Object} [options] - Merge options
 * @param {boolean} [options.strict=false] - Throw on unknown role IDs unless allowNew: true
 * @returns {Array} Merged roles array
 */
function mergeRoles(baseRoles, customRoles, companyId, { strict = false } = {}) {
  const merged = [...baseRoles];

  // Create a map of base roles by id for quick lookup
  const baseMap = new Map();
  baseRoles.forEach(role => {
    if (role.id) {
      baseMap.set(role.id, role);
    }
  });

  // Process each custom role
  customRoles.forEach(customRole => {
    if (!customRole.id) {
      if (strict) {
        throw new Error(`Custom role missing required "id" under experience "${companyId}"`);
      }
      console.warn('Custom role missing id, skipping:', customRole.title);
      return;
    }

    const baseRole = baseMap.get(customRole.id);

    if (baseRole) {
      // Role exists in base, merge it
      const mergedRole = { ...baseRole };

      // Override role fields if present in custom
      if (customRole.title) mergedRole.title = customRole.title;
      if (customRole.period) mergedRole.period = customRole.period;
      if (customRole.note) mergedRole.note = customRole.note;
      if (customRole.bullets) mergedRole.bullets = customRole.bullets;
      if (customRole.keySkills) mergedRole.keySkills = customRole.keySkills;

      const index = merged.findIndex(r => r.id === customRole.id);
      merged[index] = mergedRole;
    } else if (customRole.allowNew === true || !strict) {
      // Intentionally new role (or non-strict backward-compatible mode)
      const { allowNew, ...cleanRole } = customRole;
      merged.push(cleanRole);
    } else {
      throw new Error(
        `Unknown custom role id "${customRole.id}" under experience "${companyId}" (not found in base resume; set allowNew: true if intentional)`
      );
    }
  });

  return merged;
}
