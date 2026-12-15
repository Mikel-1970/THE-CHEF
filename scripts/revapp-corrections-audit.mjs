// Behavioral regressions for the REVAPP R2 correction release.
// Providers, sessions and device storage are synthetic; no production writes.
import {execFileSync} from 'node:child_process';

const files = [
  'test-revapp-restrictions.mjs',
  'test-revapp-step-scaling.mjs',
  'test-revapp-recipe-time.mjs',
  'test-revapp-recipe-validation.mjs',
  'test-revapp-nutrition-coverage.mjs',
  'test-revapp-validation-boundaries.mjs',
  'test-ui-privacy-corrections.mjs',
  'test-registration-privacy.mjs',
  'test-revapp-ai-usage.mjs',
  'test-revapp-security-headers.mjs',
  'test-provider-metering.mjs',
  'test-provider-handler-contract.mjs',
  'test-registered-image-compression.mjs',
];
for (const file of files) execFileSync(process.execPath, ['scripts/' + file], {stdio: 'inherit'});
console.log(`PASS ${files.length} REVAPP correction suites.`);
