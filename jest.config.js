module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/.kiro'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    '.kiro/scripts/**/*.ts',
    '!.kiro/scripts/**/*.test.ts',
    '!.kiro/scripts/**/*.spec.ts'
  ],
  coverageDirectory: 'coverage',
  verbose: true,
  testTimeout: 30000
};
