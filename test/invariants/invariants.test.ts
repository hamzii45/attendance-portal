import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import authRouter from '../../backend/src/routes/auth';
import pool from '../../backend/src/config/database';

jest.mock('../../backend/src/config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

jest.mock('../../backend/src/config/env', () => ({
  __esModule: true,
  appConfig: () => ({
    jwtSecret: 'test-jwt-secret',
  }),
}));

describe('Application Security Invariants', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('login response never leaks password_hash or passwordHash fields', async () => {
    const hash = await bcrypt.hash('SecretPass123!', 10);
    (pool.query as jest.Mock).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'user@example.com',
          passwordHash: hash,
          name: 'Hamza',
        },
      ],
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'SecretPass123!' });

    expect(res.status).toBe(200);
    const bodyText = JSON.stringify(res.body);
    expect(bodyText).not.toContain('password_hash');
    expect(bodyText).not.toContain('passwordHash');
    expect(bodyText).not.toContain(hash);

    const decoded = jwt.verify(res.body.token, 'test-jwt-secret') as Record<string, unknown>;
    expect(decoded).toBeDefined();
  });

  test('database errors do not leak raw SQL or stack traces', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (pool.query as jest.Mock).mockRejectedValueOnce(
      new Error('syntax error at or near "SELECT * FROM employees"')
    );

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'SecretPass123!' });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(JSON.stringify(res.body)).not.toContain('SELECT * FROM');
    consoleSpy.mockRestore();
  });
});
