/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': [
      '@swc/jest',
      { jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } } },
    ],
  },
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/test/support/style-stub.ts',
    // `npm run test:naive` swaps the zoned-time helpers for naive Date arithmetic,
    // to show which DST tests catch it.
    ...(process.env.SLOT_TIME === 'naive' ? { '^\\./zoned$': '<rootDir>/test/support/naive-zoned.ts' } : {}),
  },
};
