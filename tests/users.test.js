const request = require('supertest');
const app  = require('../src/app');
const pool = require('../src/db');

beforeAll(async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id    SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL
    )
  `);
});

afterEach(async () => {
  await pool.query('DELETE FROM users');
});

afterAll(async () => {
  await pool.end();
});

describe('POST /users', () => {

  it('201 - creates user and stores in DB', async () => {
    const res = await request(app)
      .post('/users')
      .send({ email: 'alice@test.com' });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.email).toBe('alice@test.com');

    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      ['alice@test.com']
    );
    expect(rows.length).toBe(1);
  });

  it('400 - missing email returns error', async () => {
    const res = await request(app).post('/users').send({});
    expect(res.statusCode).toBe(400);
  });

  it('409 - duplicate email returns conflict', async () => {
    await request(app).post('/users').send({ email: 'carol@test.com' });
    const res = await request(app).post('/users').send({ email: 'carol@test.com' });
    expect(res.statusCode).toBe(409);
  });

});