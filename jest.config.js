/** @type {import('jest').Config} */
module.exports = {
  rootDir: '.',
  roots: ['<rootDir>/test'],
  testEnvironment: 'node',
  moduleDirectories: ['<rootDir>/backend/node_modules', 'node_modules'],
  moduleNameMapper: {
    '^mime$': '<rootDir>/test/mime-shim.js',
    '^express$': '<rootDir>/backend/node_modules/express',
    '^supertest$': '<rootDir>/backend/node_modules/supertest',
    '^bcryptjs$': '<rootDir>/backend/node_modules/bcryptjs',
    '^jsonwebtoken$': '<rootDir>/backend/node_modules/jsonwebtoken',
  },
  transform: {
    '^.+\\.tsx?$': [
      '<rootDir>/backend/node_modules/ts-jest',
      {
        tsconfig: '<rootDir>/backend/tsconfig.json',
        diagnostics: false,
      },
    ],
  },
};
