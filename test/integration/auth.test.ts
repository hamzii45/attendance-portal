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
  appConfig: () => ({
    jwtSecret: 'test-jwt-secret',
  }),
}));

const mockedQuery = pool.query as jest.Mock;

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  return app;
}

describe('Auth Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    const validPayload = {
      employeeId: 'EMP-101',
      name: 'Hamza',
      email: 'hamza@example.com',
      password: 'StrongPassword123!',
      department: 'Engineering',
      position: 'DevOps Trainee',
    };

    it('returns 400 when required fields are missing', async () => {
      const app = createApp();
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'hamza@example.com' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'All fields are required' });
      expect(mockedQuery).not.toHaveBeenCalled();
    });

    it('hashes password and returns 201 with created employee', async () => {
      const createdEmployee = {
        id: 1,
        employee_id: 'EMP-101',
        name: 'Hamza',
        email: 'hamza@example.com',
        department: 'Engineering',
        position: 'DevOps Trainee',
      };
      mockedQuery.mockResolvedValueOnce({ rows: [createdEmployee] });

      const app = createApp();
      const res = await request(app).post('/api/auth/register').send(validPayload);

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('Employee registered successfully');
      expect(res.body.employee).toEqual(createdEmployee);

      const queryArgs = mockedQuery.mock.calls[0][1] as unknown[];
      const storedHash = queryArgs[3] as string;
      expect(storedHash).not.toBe(validPayload.password);
      expect(await bcrypt.compare(validPayload.password, storedHash)).toBe(true);
    });

    it('returns 400 when employee already exists (Postgres 23505)', async () => {
      mockedQuery.mockRejectedValueOnce({ code: '23505' });

      const app = createApp();
      const res = await request(app).post('/api/auth/register').send(validPayload);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Employee already exists' });
    });

    it('returns 500 on unexpected database errors', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockedQuery.mockRejectedValueOnce(new Error('DB connection lost'));

      const app = createApp();
      const res = await request(app).post('/api/auth/register').send(validPayload);

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ message: 'Server error' });
      consoleSpy.mockRestore();
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 400 when user is not found', async () => {
      mockedQuery.mockResolvedValueOnce({ rows: [] });

      const app = createApp();
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'missing@example.com', password: 'secret' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Invalid credentials' });
    });

    it('returns 400 when password does not match', async () => {
      const hash = await bcrypt.hash('correct-password', 10);
      mockedQuery.mockResolvedValueOnce({
        rows: [
          {
            id: 7,
            employee_id: 'EMP-107',
            name: 'Hamza',
            email: 'hamza@example.com',
            department: 'Engineering',
            position: 'DevOps Trainee',
            passwordHash: hash,
          },
        ],
      });

      const app = createApp();
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'hamza@example.com', password: 'wrong-password' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Invalid credentials' });
    });

    it('returns 200 with JWT token and employee without passwordHash', async () => {
      const plainPassword = 'correct-password';
      const hash = await bcrypt.hash(plainPassword, 10);
      mockedQuery.mockResolvedValueOnce({
        rows: [
          {
            id: 7,
            employee_id: 'EMP-107',
            name: 'Hamza',
            email: 'hamza@example.com',
            department: 'Engineering',
            position: 'DevOps Trainee',
            passwordHash: hash,
          },
        ],
      });

      const app = createApp();
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'hamza@example.com', password: plainPassword });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.employee).toEqual({
        id: 7,
        employee_id: 'EMP-107',
        name: 'Hamza',
        email: 'hamza@example.com',
        department: 'Engineering',
        position: 'DevOps Trainee',
      });
      expect(res.body.employee.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, 'test-jwt-secret') as { id: number };
      expect(decoded.id).toBe(7);
    });
  });
});

