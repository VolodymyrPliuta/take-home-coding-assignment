import { Router } from "express";
import { calculateRentalBreakdown, validateCalculateRequest } from "../services/pricingService.js";
import { getLastRental, getPreviousRental, getRentalById, saveRental } from "../services/rentalService.js";
import { RentalSnapshot } from "../types.js";
import { sendBadRequest } from "./http.js";

const router = Router();

router.post("/rentals/calculate", (req, res) => {
  const validated = validateCalculateRequest(req.body);
  if (!validated.valid) {
    return sendBadRequest(res, "Invalid request payload.", validated.errors);
  }

  const result = calculateRentalBreakdown(validated.data);
  if (result.errors) {
    return sendBadRequest(res, "Unable to calculate rental.", result.errors);
  }

  const snapshot = result.snapshot as RentalSnapshot;
  saveRental(snapshot);

  res.status(201).json(snapshot);
});

router.get("/rentals/last", (_req, res) => {
  const rental = getLastRental();
  if (!rental) {
    return res.status(404).json({ error: "No rentals have been calculated yet." });
  }

  res.json(rental);
});

router.get("/rentals/previous", (_req, res) => {
  const rental = getPreviousRental();
  if (!rental) {
    return res.status(404).json({ error: "No previous rental found. Calculate at least two rentals." });
  }

  res.json(rental);
});

router.get("/rentals/:rentalId", (req, res) => {
  const rental = getRentalById(req.params.rentalId);
  if (!rental) {
    return res.status(404).json({ error: `Rental not found: ${req.params.rentalId}` });
  }

  res.json(rental);
});

export default router;
