import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/scripts/seed.js';

let mongod;
let app;

describe('Seed data & demo workflows', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('shareplate-seed-test'));
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('seeds demo users, listings, and claims idempotently', async () => {
    const first = await seedDatabase({ reset: true });
    expect(first.skipped).toBe(false);
    expect(first.users).toBe(4);
    expect(first.listings).toBeGreaterThanOrEqual(8);
    expect(first.claims).toBe(4);

    // Running again without reset skips duplicates
    const second = await seedDatabase({ reset: false });
    expect(second.skipped).toBe(true);

    // Demo login works
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor@shareplate.demo', password: 'SharePlate123' });
    expect(login.status).toBe(200);

    // Public summary reflects seeded completed pickups
    const stats = await request(app).get('/api/stats/summary');
    expect(stats.status).toBe(200);
    expect(stats.body.data.totalMealsRescued).toBe(50);
    expect(stats.body.data.completedHandovers).toBe(2);
    expect(stats.body.data.availableListings).toBeGreaterThanOrEqual(7);
  });
});
