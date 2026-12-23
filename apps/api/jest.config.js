module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  testMatch: ['**/*.spec.ts'],
  extensionsToTreatAsEsm: ['.ts'],

  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        diagnostics: false,
        tsconfig: {
          module: 'ESNext',
          target: 'ES2021',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          esModuleInterop: true,
          strictNullChecks: true,
          skipLibCheck: true
        }
      }
    ]
  },

  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1'
  },

  clearMocks: true,

  collectCoverageFrom: [
    'src/modules/marketplace/**/*.ts',
    '!src/modules/marketplace/**/*.module.ts',
    '!src/modules/marketplace/**/*.controller.ts',
    '!**/*.spec.ts'
  ]
};