#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Coverage Report Generator
 * Aggregates and displays coverage information from all packages
 */

const PACKAGES = [
  { name: 'Frontend', path: 'apps/frontend/coverage/coverage-summary.json' },
  { name: 'Backend', path: 'apps/backend/coverage/coverage-summary.json' },
  { name: 'Shared', path: 'packages/shared/coverage/coverage-summary.json' }
];

function readCoverageFile(path) {
  try {
    if (!existsSync(path)) {
      return null;
    }
    const content = readFileSync(path, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading coverage file ${path}:`, error.message);
    return null;
  }
}

function formatPercentage(value) {
  return `${value.toFixed(2)}%`;
}

function formatCoverageMetric(metric) {
  if (!metric) return 'N/A';
  return `${metric.covered}/${metric.total} (${formatPercentage(metric.pct)})`;
}

function getCoverageColor(percentage) {
  if (percentage >= 90) return '\x1b[32m'; // Green
  if (percentage >= 80) return '\x1b[33m'; // Yellow
  if (percentage >= 70) return '\x1b[35m'; // Magenta
  return '\x1b[31m'; // Red
}

function resetColor() {
  return '\x1b[0m';
}

function displayPackageCoverage(packageName, coverage) {
  console.log(`\n=== ${packageName} Coverage ===`);
  
  if (!coverage || !coverage.total) {
    console.log('No coverage data available');
    return;
  }

  const { lines, functions, branches, statements } = coverage.total;
  
  console.log(`Lines:      ${getCoverageColor(lines.pct)}${formatCoverageMetric(lines)}${resetColor()}`);
  console.log(`Functions:  ${getCoverageColor(functions.pct)}${formatCoverageMetric(functions)}${resetColor()}`);
  console.log(`Branches:   ${getCoverageColor(branches.pct)}${formatCoverageMetric(branches)}${resetColor()}`);
  console.log(`Statements: ${getCoverageColor(statements.pct)}${formatCoverageMetric(statements)}${resetColor()}`);
}

function calculateAggregateCoverage(coverages) {
  const validCoverages = coverages.filter(c => c && c.total);
  
  if (validCoverages.length === 0) {
    return null;
  }

  const aggregate = {
    lines: { covered: 0, total: 0 },
    functions: { covered: 0, total: 0 },
    branches: { covered: 0, total: 0 },
    statements: { covered: 0, total: 0 }
  };

  validCoverages.forEach(coverage => {
    const { lines, functions, branches, statements } = coverage.total;
    aggregate.lines.covered += lines.covered;
    aggregate.lines.total += lines.total;
    aggregate.functions.covered += functions.covered;
    aggregate.functions.total += functions.total;
    aggregate.branches.covered += branches.covered;
    aggregate.branches.total += branches.total;
    aggregate.statements.covered += statements.covered;
    aggregate.statements.total += statements.total;
  });

  // Calculate percentages
  Object.keys(aggregate).forEach(key => {
    const metric = aggregate[key];
    metric.pct = metric.total > 0 ? (metric.covered / metric.total) * 100 : 0;
  });

  return aggregate;
}

function displayAggregateCoverage(aggregate) {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`${' '.repeat(15)}AGGREGATE COVERAGE`);
  console.log(`${'='.repeat(50)}`);
  
  if (!aggregate) {
    console.log('No coverage data available for aggregation');
    return;
  }

  const { lines, functions, branches, statements } = aggregate;
  
  console.log(`Lines:      ${getCoverageColor(lines.pct)}${formatCoverageMetric(lines)}${resetColor()}`);
  console.log(`Functions:  ${getCoverageColor(functions.pct)}${formatCoverageMetric(functions)}${resetColor()}`);
  console.log(`Branches:   ${getCoverageColor(branches.pct)}${formatCoverageMetric(branches)}${resetColor()}`);
  console.log(`Statements: ${getCoverageColor(statements.pct)}${formatCoverageMetric(statements)}${resetColor()}`);
}

function displayCoverageThresholds() {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`${' '.repeat(18)}THRESHOLDS`);
  console.log(`${'='.repeat(50)}`);
  console.log(`Frontend/Backend: 80% minimum`);
  console.log(`Shared Package:   90% minimum`);
  console.log(`\n${getCoverageColor(90)}■${resetColor()} >= 90% (Excellent)`);
  console.log(`${getCoverageColor(80)}■${resetColor()} >= 80% (Good)`);
  console.log(`${getCoverageColor(70)}■${resetColor()} >= 70% (Needs Improvement)`);
  console.log(`${getCoverageColor(50)}■${resetColor()} <  70% (Poor)`);
}

function displayCoverageArtifacts() {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`${' '.repeat(15)}COVERAGE ARTIFACTS`);
  console.log(`${'='.repeat(50)}`);
  
  PACKAGES.forEach(pkg => {
    const htmlPath = pkg.path.replace('coverage-summary.json', 'index.html');
    const jsonPath = pkg.path.replace('coverage-summary.json', 'coverage-final.json');
    
    console.log(`\n${pkg.name}:`);
    console.log(`  HTML Report: ${htmlPath}`);
    console.log(`  JSON Report: ${jsonPath}`);
    console.log(`  Summary:     ${pkg.path}`);
  });
}

function main() {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`${' '.repeat(18)}COVERAGE REPORT`);
  console.log(`${' '.repeat(15)}Sim-Sat Test Suite`);
  console.log(`${'='.repeat(60)}`);

  const coverages = PACKAGES.map(pkg => {
    const coverage = readCoverageFile(pkg.path);
    displayPackageCoverage(pkg.name, coverage);
    return coverage;
  });

  const aggregate = calculateAggregateCoverage(coverages);
  displayAggregateCoverage(aggregate);
  displayCoverageThresholds();
  displayCoverageArtifacts();

  console.log(`\n${'='.repeat(60)}\n`);

  // Exit with error code if coverage is too low
  if (aggregate) {
    const minCoverage = Math.min(
      aggregate.lines.pct,
      aggregate.functions.pct,
      aggregate.branches.pct,
      aggregate.statements.pct
    );
    
    if (minCoverage < 70) {
      console.log(`⚠️  WARNING: Coverage below 70% threshold (${formatPercentage(minCoverage)})`);
      process.exit(1);
    } else if (minCoverage < 80) {
      console.log(`⚠️  NOTICE: Coverage below 80% target (${formatPercentage(minCoverage)})`);
    } else {
      console.log(`✅ Coverage meets quality standards (${formatPercentage(minCoverage)})`);
    }
  }
}

main(); 