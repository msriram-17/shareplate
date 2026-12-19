import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Claim } from '../src/models/Claim.js';
import { FoodListing } from '../src/models/FoodListing.js';
import { User } from '../src/models/User.js';

let mongod;
let app;

const hoursFromNow = (h) => new Date(Date.now() + h * 60 * 60 * 1000).toISOString();

async function registerUser(overrides = {}) {
  const payload = {
    name: 'Test User',
    email: `user-${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123',
    role: 'both',
    organization: 'Test Org',
    neighborhood: 'Indiranagar',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, token: res.body?.data?.token, user: res.body?.data?.user, payload };
}

function makeListingPayload(overrides = {}) {
  return {
    title: 'Fresh Vegetable Biryani Trays',
    description: 'Clean, sealed leftover trays from an afternoon office lunch event.',
    category: 'Cooked Meals',
    dietaryTags: ['Veg', 'Nut-Free'],
    quantity: 10,
    unit: 'servings',
    totalServings: 10,
    pickupAddress: '42 Main Road, Back Entrance',
    neighborhood: 'Indiranagar',
    pickupInstructions: 'Ask security for SharePlate parcel.',
    pickupWindowStart: hoursFromNow(1),
    pickupWindowEnd: hoursFromNow(4),
    expiresAt: hoursFromNow(6),
    ...overrides,
  };
}

describe('SharePlate REST API', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('shareplate-test'));
    app = createApp();
  });

  beforeEach(async () => {
    await Promise.all([Claim.deleteMany({}), FoodListing.deleteMany({}), User.deleteMany({})]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  describe('Health & Error Handling', () => {
    it('returns health status with connected database', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.database).toBe('connected');
    });

    it('returns structured 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent-endpoint');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    });

    it('returns 400 for malformed listing ObjectId', async () => {
      const res = await request(app).get('/api/listings/not-a-valid-id');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Authentication', () => {
    it('registers a user, hides passwordHash, logs in, and fetches /me', async () => {
      const { res, token, payload } = await registerUser({ email: 'meera@example.com' });
      expect(res.status).toBe(201);
      expect(token).toBeTruthy();
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'meera@example.com', password: payload.password });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.token).toBeTruthy();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('meera@example.com');
    });

    it('rejects duplicate emails with 409', async () => {
      await registerUser({ email: 'dup@example.com' });
      const { res } = await registerUser({ email: 'dup@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects weak passwords and invalid login credentials', async () => {
      const { res } = await registerUser({ password: 'short' });
      expect(res.status).toBe(400);

      const badLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'missing@example.com', password: 'WrongPassword1' });
      expect(badLogin.status).toBe(401);
    });
  });

  describe('Food Listings CRUD & Filtering', () => {
    it('creates, filters, updates, and deletes a listing', async () => {
      const donor = await registerUser({ email: 'donor@example.com', role: 'donor' });
      const other = await registerUser({ email: 'other@example.com', role: 'donor' });

      const createRes = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${donor.token}`)
        .send(makeListingPayload());

      expect(createRes.status).toBe(201);
      const listingId = createRes.body.data.listing.id;
      expect(createRes.body.data.listing.availableServings).toBe(10);

      // List & search
      const listRes = await request(app)
        .get('/api/listings')
        .query({ category: 'Cooked Meals', dietary: 'Veg', search: 'Biryani' });
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.items).toHaveLength(1);

      // Other user cannot update
      const forbidRes = await request(app)
        .patch(`/api/listings/${listingId}`)
        .set('Authorization', `Bearer ${other.token}`)
        .send({ title: 'Unauthorized Edit Attempt' });
      expect(forbidRes.status).toBe(403);

      // Owner can update
      const updateRes = await request(app)
        .patch(`/api/listings/${listingId}`)
        .set('Authorization', `Bearer ${donor.token}`)
        .send({ totalServings: 14 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.listing.availableServings).toBe(14);

      // Owner can delete when no active claims exist
      const delRes = await request(app)
        .delete(`/api/listings/${listingId}`)
        .set('Authorization', `Bearer ${donor.token}`);
      expect(delRes.status).toBe(200);
    });

    it('rejects listings with invalid time windows', async () => {
      const donor = await registerUser();
      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${donor.token}`)
        .send(
          makeListingPayload({
            pickupWindowStart: hoursFromNow(5),
            pickupWindowEnd: hoursFromNow(2),
          })
        );
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Atomic Claim Lifecycle & Impact Stats', () => {
    it('prevents self-claim and over-claiming under concurrency', async () => {
      const donor = await registerUser({ email: 'd1@example.com' });
      const recA = await registerUser({ email: 'r1@example.com' });
      const recB = await registerUser({ email: 'r2@example.com' });

      const created = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${donor.token}`)
        .send(makeListingPayload({ totalServings: 6, quantity: 6 }));
      const listingId = created.body.data.listing.id;

      // Donor cannot claim own listing
      const selfClaim = await request(app)
        .post('/api/claims')
        .set('Authorization', `Bearer ${donor.token}`)
        .send({ listingId, servingsClaimed: 2 });
      expect(selfClaim.status).toBe(400);
      expect(selfClaim.body.error.code).toBe('SELF_CLAIM_FORBIDDEN');

      // Two concurrent claims for 4 servings each on a 6-serving listing: exactly one must succeed
      const [claimA, claimB] = await Promise.all([
        request(app)
          .post('/api/claims')
          .set('Authorization', `Bearer ${recA.token}`)
          .send({ listingId, servingsClaimed: 4 }),
        request(app)
          .post('/api/claims')
          .set('Authorization', `Bearer ${recB.token}`)
          .send({ listingId, servingsClaimed: 4 }),
      ]);

      const statuses = [claimA.status, claimB.status].sort();
      expect(statuses).toEqual([201, 409]);

      const listingAfter = await request(app).get(`/api/listings/${listingId}`);
      expect(listingAfter.body.data.listing.availableServings).toBe(2);
    });

    it('restores servings when cancelled and updates impact stats when picked up', async () => {
      const donor = await registerUser({ email: 'd2@example.com' });
      const recipient = await registerUser({ email: 'r3@example.com' });

      const created = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${donor.token}`)
        .send(makeListingPayload({ totalServings: 5, quantity: 5 }));
      const listingId = created.body.data.listing.id;

      // Claim 5 servings -> listing becomes reserved
      const claim1 = await request(app)
        .post('/api/claims')
        .set('Authorization', `Bearer ${recipient.token}`)
        .send({ listingId, servingsClaimed: 5, pickupNote: 'On the way' });
      expect(claim1.status).toBe(201);
      const claim1Id = claim1.body.data.claim.id;

      const reservedListing = await request(app).get(`/api/listings/${listingId}`);
      expect(reservedListing.body.data.listing.status).toBe('reserved');
      expect(reservedListing.body.data.listing.availableServings).toBe(0);

      // Cancel restores servings and reopens listing
      const cancelRes = await request(app)
        .patch(`/api/claims/${claim1Id}/status`)
        .set('Authorization', `Bearer ${recipient.token}`)
        .send({ status: 'cancelled', note: 'Traffic delay' });
      expect(cancelRes.status).toBe(200);

      const reopenedListing = await request(app).get(`/api/listings/${listingId}`);
      expect(reopenedListing.body.data.listing.status).toBe('available');
      expect(reopenedListing.body.data.listing.availableServings).toBe(5);

      // Re-claim, confirm, and mark picked up with verification code
      const claim2 = await request(app)
        .post('/api/claims')
        .set('Authorization', `Bearer ${recipient.token}`)
        .send({ listingId, servingsClaimed: 5 });
      const claim2Id = claim2.body.data.claim.id;
      const pickupCode = claim2.body.data.claim.pickupCode;

      // Recipient cannot confirm their own claim
      const badConfirm = await request(app)
        .patch(`/api/claims/${claim2Id}/status`)
        .set('Authorization', `Bearer ${recipient.token}`)
        .send({ status: 'confirmed' });
      expect(badConfirm.status).toBe(403);

      // Donor confirms
      const confirmRes = await request(app)
        .patch(`/api/claims/${claim2Id}/status`)
        .set('Authorization', `Bearer ${donor.token}`)
        .send({ status: 'confirmed' });
      expect(confirmRes.status).toBe(200);

      // Wrong pickup code fails
      const wrongCode = await request(app)
        .patch(`/api/claims/${claim2Id}/status`)
        .set('Authorization', `Bearer ${donor.token}`)
        .send({ status: 'picked_up', pickupCode: 'SP-WRONG1' });
      expect(wrongCode.status).toBe(400);

      // Right pickup code completes handover
      const pickupRes = await request(app)
        .patch(`/api/claims/${claim2Id}/status`)
        .set('Authorization', `Bearer ${donor.token}`)
        .send({ status: 'picked_up', pickupCode });
      expect(pickupRes.status).toBe(200);
      expect(pickupRes.body.data.claim.status).toBe('picked_up');

      const completedListing = await request(app).get(`/api/listings/${listingId}`);
      expect(completedListing.body.data.listing.status).toBe('completed');

      const statsRes = await request(app).get('/api/stats/summary');
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.totalMealsRescued).toBe(5);
      expect(statsRes.body.data.completedHandovers).toBe(1);
    });
  });
});
