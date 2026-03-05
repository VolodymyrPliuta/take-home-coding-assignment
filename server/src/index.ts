import cors from "cors";
import express from "express";
import { listCatalog, updateCatalogRate } from "./catalog.js";
import { calculateRentalBreakdown, validateCalculateRequest } from "./pricing.js";
import { ApiError, RentalSnapshot } from "./types.js";

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

const rentalsStore = new Map<string, RentalSnapshot>();

function sendBadRequest(res: express.Response, message: string, details?: string[]): void {
  const payload: ApiError = { error: message };
  if (details && details.length > 0) payload.details = details;
  res.status(400).json(payload);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/catalog", (_req, res) => {
  res.json({ items: listCatalog() });
});

app.patch("/api/catalog/:itemId/rate", (req, res) => {
  const { itemId } = req.params;
  const { dailyRate } = req.body as { dailyRate?: unknown };

  if (typeof dailyRate !== "number" || !Number.isFinite(dailyRate) || dailyRate <= 0) {
    return sendBadRequest(res, "dailyRate must be a positive number.");
  }

  const updated = updateCatalogRate(itemId, Math.round((dailyRate + Number.EPSILON) * 100) / 100);
  if (!updated) {
    return res.status(404).json({ error: `Catalog item not found: ${itemId}` });
  }

  res.json({ item: updated });
});

app.post("/api/rentals/calculate", (req, res) => {
  const validated = validateCalculateRequest(req.body);
  if (!validated.valid) {
    return sendBadRequest(res, "Invalid request payload.", validated.errors);
  }

  const result = calculateRentalBreakdown(validated.data);
  if (result.errors) {
    return sendBadRequest(res, "Unable to calculate rental.", result.errors);
  }

  const snapshot = result.snapshot as RentalSnapshot;
  rentalsStore.set(snapshot.rentalId, snapshot);

  res.status(201).json(snapshot);
});

app.get("/api/rentals/last", (_req, res) => {
  const lastRental = Array.from(rentalsStore.values()).at(-1);
  if (!lastRental) {
    return res.status(404).json({ error: "No rentals have been calculated yet." });
  }

  res.json(lastRental);
});

app.get("/api/rentals/previous", (_req, res) => {
  const rentals = Array.from(rentalsStore.values());
  const previousRental = rentals.at(-2);
  if (!previousRental) {
    return res.status(404).json({ error: "No previous rental found. Calculate at least two rentals." });
  }

  res.json(previousRental);
});

app.get("/api/rentals/:rentalId", (req, res) => {
  const rental = rentalsStore.get(req.params.rentalId);
  if (!rental) {
    return res.status(404).json({ error: `Rental not found: ${req.params.rentalId}` });
  }

  res.json(rental);
});

app.listen(PORT, () => {
  console.log(`B&H Rental server running on http://localhost:${PORT}`);
});
