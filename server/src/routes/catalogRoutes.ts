import { Router } from "express";
import { listCatalog, updateCatalogRate } from "../services/catalogService.js";
import { sendBadRequest } from "./http.js";

const router = Router();

router.get("/catalog", (_req, res) => {
  res.json({ items: listCatalog() });
});

router.patch("/catalog/:itemId/rate", (req, res) => {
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

export default router;
