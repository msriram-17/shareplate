# Code0 Completion & Interview Prep Guide

Before submitting SharePlate to Frigga Cloud, follow this checklist so your submission is **100% authentic**, verifiable, and interview-ready.

---

## 1. Install & Run Code0 on 5 Real Activities

Install **Code0** from the VS Code Marketplace:  
https://marketplace.visualstudio.com/items?itemName=frigga.code0

Open the `Shareplate` folder in VS Code and actually run Code0 on these 5 concrete tasks, then fill in the matching `[TODO]` entries in `README.md` with your real notes:

1. **Atomic Concurrency Review (`server/src/services/claimService.js`)**
   - Ask Code0 to trace `createAtomicClaim()` and explain what prevents double-booking if two recipients hit `POST /api/claims` at the same millisecond.
   - Independently verify by running `npm test` and reading the concurrency test in `server/tests/api.test.js`.
2. **Zod Validation Audit (`server/src/validators/schemas.js`)**
   - Ask Code0 to check `createListingSchema` and `updateListingSchema` for missing edge cases (e.g., negative servings, URL protocol injection, past expiry dates).
   - Independently verify by submitting an invalid payload through the UI form or Postman/curl.
3. **Frontend Component Review (`client/src/pages/DashboardPage.jsx`)**
   - Ask Code0 to review tab state, pickup-code verification modal UX, and error handling when an API call fails.
   - Test manually by confirming a request and trying a wrong pickup code vs. the real pickup code.
4. **MongoDB Aggregation Check (`server/src/services/impactService.js`)**
   - Ask Code0 to explain the `$match` → `$group` pipelines in `getCommunityImpact()` and identify what indexes help performance at scale.
   - Verify the returned numbers match the seeded completed claims (`28 + 22 = 50` meals rescued).
5. **Test Coverage Expansion (`server/tests/api.test.js`)**
   - Ask Code0 to help write one additional integration test (for example: rejecting malformed JSON with `400 INVALID_JSON`, or verifying an expired listing cannot be claimed).
   - Run `npm test` and commit the passing test so your Git history shows genuine Code0-assisted development!

---

## 2. Capture Screenshots & Optional Demo Video

Run the app locally (`npm run dev:memory` or `npm run dev` with MongoDB) and capture:
- `docs/screenshots/home.png` — Hero + stats + listing grid
- `docs/screenshots/detail.png` — Listing detail page + reservation/pickup code card
- `docs/screenshots/dashboard.png` — Dashboard with Incoming Requests & Pickup Code modal
- `docs/screenshots/impact.png` — Community Impact page with category bar chart

Update the **Screenshots & Demo** section in `README.md` with relative markdown links (`![Home](docs/screenshots/home.png)`).

---

## 3. Quick Interview Talking Points (Understand Every Layer)

Be ready to clearly explain:
- **Why conditional `findOneAndUpdate` instead of `findById` → decrement → `save()`?**  
  A read-modify-write sequence creates a race condition where two concurrent requests both see enough servings and oversell. Using `{ availableServings: { $gte: servingsClaimed }, status: 'available' }` inside `findOneAndUpdate` lets MongoDB evaluate and decrement atomically on a single document.
- **What happens if `Claim.create()` throws after servings were decremented?**  
  `restoreListingServings()` runs as a compensating rollback so inventory is never leaked. (And note that with a MongoDB replica set / Atlas, multi-document transactions can wrap both operations.)
- **How are passwords & tokens protected?**  
  `bcryptjs` hashes passwords (cost 10); `passwordHash` has `select: false` and is stripped in `toJSON`; JWTs are signed with `env.jwtSecret`; auth routes are rate-limited; `helmet` and CORS origin allow-listing are enabled.
- **How does centralized error handling work?**  
  `asyncHandler` forwards rejected promises to `errorHandler`, which normalizes Zod errors, Mongoose `ValidationError`/`CastError`/`11000`, JWT failures, and custom `AppError`s into one consistent JSON envelope.

---

## 4. Publish to a Public GitHub Repository

```bash
git remote add origin https://github.com/<your-username>/shareplate.git
git branch -M main
git push -u origin main
```

Before sending the email to Frigga Cloud:
- Verify the repository visibility is **Public**.
- Verify `.env` is **not** committed (`.gitignore` already excludes it).
- Verify `README.md` has your real **Code0** notes and **screenshots**.
