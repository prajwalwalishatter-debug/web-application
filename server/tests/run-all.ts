import { spawnSync } from 'child_process';
import path from 'path';

const testFiles = [
  'tests/query-builder.test.ts',
  'tests/auth.test.ts',
  'tests/listings-api.test.ts',
  'tests/search-page.test.ts',
  'tests/search-filters.test.ts',
  'tests/property-workflow.test.ts',
  'tests/homepage-cleanup.test.ts',
  'tests/listings-debug-and-map.test.ts',
  'tests/india-states.test.ts',
  'tests/property-booking.test.ts',
];

let failed = false;

for (const testFile of testFiles) {
  console.info(`\n========================================`);
  console.info(`Running: ${testFile}`);
  console.info(`========================================\n`);

  const result = spawnSync(
    process.execPath,
    ['-r', 'ts-node/register', '-r', 'dotenv/config', testFile],
    {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
      shell: false,
    }
  );

  if (result.status !== 0) {
    console.error(`FAILED: ${testFile} (Exit code: ${result.status})`);
    failed = true;
    break;
  }
}

if (failed) {
  process.exit(1);
} else {
  console.info('\n========================================');
  console.info('ALL TEST SUITES PASSED SUCCESSFULLY!');
  console.info('========================================\n');
}
