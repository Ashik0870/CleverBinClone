#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test configurations
const testConfigs = [
  {
    name: 'Server-side Tests',
    command: 'npx',
    args: ['jest', '--config', 'jest.config.js', '--coverage', '--verbose'],
    description: 'Running backend API, authentication, storage, and route tests'
  },
  {
    name: 'Client-side Tests',
    command: 'npx',
    args: ['jest', '--config', 'jest.config.client.js', '--coverage', '--verbose'],
    description: 'Running frontend component, hook, and page tests'
  }
];

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runTest(config) {
  return new Promise((resolve, reject) => {
    log(`\n${config.description}`, 'cyan');
    log(`Running: ${config.command} ${config.args.join(' ')}`, 'yellow');
    log('=' * 60, 'blue');

    const process = spawn(config.command, config.args, {
      stdio: 'inherit',
      shell: true,
      cwd: path.resolve(__dirname, '..')
    });

    process.on('close', (code) => {
      if (code === 0) {
        log(`\n✅ ${config.name} completed successfully`, 'green');
        resolve();
      } else {
        log(`\n❌ ${config.name} failed with code ${code}`, 'red');
        reject(new Error(`${config.name} failed`));
      }
    });

    process.on('error', (error) => {
      log(`\n❌ ${config.name} error: ${error.message}`, 'red');
      reject(error);
    });
  });
}

async function runAllTests() {
  log('🚀 Starting comprehensive test suite for Question Paper Generator', 'bright');
  log('This will run all unit tests, integration tests, and generate coverage reports\n', 'cyan');

  const results = {
    passed: 0,
    failed: 0,
    total: testConfigs.length
  };

  for (const config of testConfigs) {
    try {
      await runTest(config);
      results.passed++;
    } catch (error) {
      results.failed++;
      log(`Continuing with remaining tests...\n`, 'yellow');
    }
  }

  // Final summary
  log('\n' + '=' * 60, 'blue');
  log('📊 TEST SUITE SUMMARY', 'bright');
  log('=' * 60, 'blue');
  log(`Total test suites: ${results.total}`, 'cyan');
  log(`Passed: ${results.passed}`, results.passed > 0 ? 'green' : 'yellow');
  log(`Failed: ${results.failed}`, results.failed > 0 ? 'red' : 'green');
  
  if (results.failed === 0) {
    log('\n🎉 All test suites completed successfully!', 'green');
    log('Coverage reports have been generated in the coverage/ directory', 'cyan');
    process.exit(0);
  } else {
    log('\n⚠️  Some test suites failed. Please check the output above.', 'red');
    process.exit(1);
  }
}

// Handle process interruption
process.on('SIGINT', () => {
  log('\n\n⚠️  Test execution interrupted by user', 'yellow');
  process.exit(130);
});

process.on('SIGTERM', () => {
  log('\n\n⚠️  Test execution terminated', 'yellow');
  process.exit(143);
});

// Run the test suite
runAllTests().catch((error) => {
  log(`\n💥 Unexpected error: ${error.message}`, 'red');
  process.exit(1);
});