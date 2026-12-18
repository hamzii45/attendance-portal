import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from '../../backend/src/middleware/auth';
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

function createMockRes() {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
}

describe('Auth Middleware Unit Tests', () => {
  const next: NextFunction = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects missing Authorization header with 401 and does not call next', async () => {
    const req = { headers: {} } as Request;
    const res = createMockRes();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects malformed or invalid JWT with 403', async () => {
    const req = { headers: { authorization: 'Bearer not-a-valid-token' } } as Request;
    const res = createMockRes();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('accepts valid JWT, loads user from DB, attaches user payload, and calls next', async () => {
    (pool.query as jest.Mock).mockResolvedValueOnce({
      rows: [{ id: 42, email: 'emp@example.com', role: 'employee' }],
    });

    const token = jwt.sign({ id: 42, email: 'emp@example.com' }, 'test-jwt-secret', {
      expiresIn: '1h',
    });
    const req = { headers: { authorization: `Bearer ${token}` } } as Request & {
      user?: unknown;
    };
    const res = createMockRes();

    await authenticateToken(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toMatchObject({ id: 42, email: 'emp@example.com' });
  });
});
