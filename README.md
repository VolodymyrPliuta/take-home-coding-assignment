# B&H Photo Video - Rental Pricing Calculator

A full-stack rental pricing calculator with:
- React frontend
- Node.js + Express backend
- In-memory storage for calculated rentals (no database)

## Project Structure

- `server/`: Express API + pricing engine + in-memory stores
- `client/`: React app (Vite)

## How to Run

1. Clone the repository:

```bash
git clone https://github.com/VolodymyrPliuta/take-home-coding-assignment.git
cd take-home-coding-assignment
```

2. Install backend dependencies:

```bash
cd server
npm install
npm run dev
```

Backend runs on `http://localhost:3001`.

3. In a second terminal, install frontend dependencies:

```bash
cd client
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

4. Open the app in a browser:
- `http://localhost:5173`

Optional frontend API base URL override:
- Set `VITE_API_BASE_URL`, e.g. `VITE_API_BASE_URL=http://localhost:3001 npm run dev`

## API Summary

- `GET /api/catalog`
  - List all equipment items.
- `PATCH /api/catalog/:itemId/rate`
  - Update an item's daily rate.
  - Body: `{ "dailyRate": 99.5 }`
- `POST /api/rentals/calculate`
  - Calculate and save a rental snapshot.
  - Body:

```json
{
  "location": "New York",
  "startDate": "2026-02-15",
  "returnDate": "2026-02-16",
  "items": [
    { "itemId": "cam-sony-a7iv", "insuranceSelected": true },
    { "itemId": "audio-mkh416", "insuranceSelected": true }
  ]
}
```

- `GET /api/rentals/:rentalId`
  - Retrieve previously calculated snapshot by ID.

## Key Design Decisions

1. Backend as source of truth for pricing
- All business rules are enforced server-side so UI cannot bypass logic.

2. Snapshot-based persistence for correctness over time
- A full rental breakdown (including per-item rate at calculation) is stored in memory.
- Retrieval returns that immutable snapshot.
- Later catalog rate changes do not affect prior rentals.

3. Location-aware date interpretation
- User selects New York, Los Angeles, or London.
- Dates are interpreted in that location timezone and rental days are full-day differences.

4. In-memory storage only
- Meets assignment requirement (no database).
- Data resets on server restart.

## Key Design Decisions (Plain English)

1. Pricing rules are enforced on the backend, so users always get consistent totals.
2. Each calculation is saved as a snapshot, so older rentals keep their original prices even after catalog rate updates.
3. Rental dates are interpreted in the selected location's timezone, so day counts stay correct by city.
4. Data is stored in server memory only, which keeps implementation simple but resets when the server restarts.

## Assumptions and Trade-offs

- Currency is USD.
- Amounts are rounded to two decimals in output.
- Duplicate item IDs in one request are rejected.
- Basic manual validation was used instead of a schema validation library (faster, less boilerplate).
- No authentication is implemented for the catalog rate update endpoint (assignment scope).
- No test cases for simplicity, only because it's not a production system.

## Correctness Verification (Manual Validation)

Run the following manual checks:

1. Date rule
- `2026-02-15` to `2026-02-16` yields `1` rental day.
- Same-day or return-before-start must fail.

2. Discount tiers
- 2 days => 0%
- 3 to 6 days => 10%
- 7 to 13 days => 15%
- 14+ days => 20%

3. Insurance eligibility
- Camera/Lens/Lighting with insurance selected => 6% of item base cost.
- Audio/Accessories with insurance selected => insurance is `0.00`.

4. Tax
- Verify tax is 8.875% applied after discount and including insurance.

5. Multi-item breakdown
- Verify per-item base and insurance lines sum to displayed totals.

6. Historical price accuracy
- Calculate rental A and note totals.
- Update one item rate via `PATCH /api/catalog/:itemId/rate`.
- Calculate rental B and verify new rate is used.
- Retrieve rental A and verify original totals/rates are unchanged.

## Approximate Time Spent

- ~2.5 hours total.
- Reviewed requirements first.
- Used Codex in two phases: planning, then execution.
- Ran manual testing for core flows.
- Skipped unit/integration tests for this assignment to avoid extra setup overhead.
- Found and fixed a few minor issues, then refined the code.
