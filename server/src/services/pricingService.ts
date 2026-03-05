import { DateTime } from "luxon";
import { getCatalogItem } from "./catalogService.js";
import {
  CalculateRentalRequest,
  Category,
  ItemBreakdown,
  LOCATIONS,
  LocationName,
  RentalSnapshot,
  TimeZone
} from "../types.js";

const INSURANCE_ELIGIBLE = new Set<Category>(["Camera", "Lens", "Lighting"]);
const SALES_TAX_RATE = 0.08875;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidIsoDate(dateValue: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateValue);
}

function getDiscountRate(rentalDays: number): number {
  if (rentalDays >= 14) return 0.2;
  if (rentalDays >= 7) return 0.15;
  if (rentalDays >= 3) return 0.1;
  return 0;
}

function validateAndGetTimeZone(location: LocationName): TimeZone | null {
  return LOCATIONS[location] ?? null;
}

function rentalDaysBetween(startDate: string, returnDate: string, timeZone: TimeZone): number | null {
  const start = DateTime.fromISO(startDate, { zone: timeZone }).startOf("day");
  const end = DateTime.fromISO(returnDate, { zone: timeZone }).startOf("day");

  if (!start.isValid || !end.isValid) {
    return null;
  }

  const diff = end.diff(start, "days").days;
  return Number.isInteger(diff) ? diff : Math.floor(diff);
}

export function validateCalculateRequest(payload: unknown): { valid: true; data: CalculateRentalRequest } | { valid: false; errors: string[] } {
  const errors: string[] = [];

  if (typeof payload !== "object" || payload === null) {
    return { valid: false, errors: ["Request body must be an object."] };
  }

  const req = payload as Partial<CalculateRentalRequest>;

  if (!req.location || typeof req.location !== "string" || !(req.location in LOCATIONS)) {
    errors.push("location must be one of: New York, Los Angeles, London.");
  }

  if (!req.startDate || typeof req.startDate !== "string" || !isValidIsoDate(req.startDate)) {
    errors.push("startDate must be a valid date string in YYYY-MM-DD format.");
  }

  if (!req.returnDate || typeof req.returnDate !== "string" || !isValidIsoDate(req.returnDate)) {
    errors.push("returnDate must be a valid date string in YYYY-MM-DD format.");
  }

  if (!Array.isArray(req.items) || req.items.length === 0) {
    errors.push("items must be a non-empty array.");
  } else {
    req.items.forEach((item, idx) => {
      if (!item || typeof item !== "object") {
        errors.push(`items[${idx}] must be an object.`);
        return;
      }
      if (typeof item.itemId !== "string" || item.itemId.length === 0) {
        errors.push(`items[${idx}].itemId must be a non-empty string.`);
      }
      if (typeof item.insuranceSelected !== "boolean") {
        errors.push(`items[${idx}].insuranceSelected must be boolean.`);
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      location: req.location as LocationName,
      startDate: req.startDate as string,
      returnDate: req.returnDate as string,
      items: req.items as CalculateRentalRequest["items"]
    }
  };
}

export function calculateRentalBreakdown(request: CalculateRentalRequest): { snapshot?: RentalSnapshot; errors?: string[] } {
  const errors: string[] = [];
  const timeZone = validateAndGetTimeZone(request.location);
  if (!timeZone) {
    errors.push("Invalid location.");
    return { errors };
  }

  const rentalDays = rentalDaysBetween(request.startDate, request.returnDate, timeZone);
  if (rentalDays === null) {
    errors.push("Invalid startDate or returnDate.");
    return { errors };
  }

  if (rentalDays <= 0) {
    errors.push("returnDate must be after startDate.");
    return { errors };
  }

  const seen = new Set<string>();
  const itemBreakdowns: ItemBreakdown[] = [];

  for (const selected of request.items) {
    const item = getCatalogItem(selected.itemId);
    if (!item) {
      errors.push(`Unknown itemId: ${selected.itemId}`);
      continue;
    }

    if (seen.has(selected.itemId)) {
      errors.push(`Duplicate itemId is not allowed: ${selected.itemId}`);
      continue;
    }
    seen.add(selected.itemId);

    const baseCost = round2(item.dailyRate * rentalDays);
    const insuranceCost = selected.insuranceSelected && INSURANCE_ELIGIBLE.has(item.category)
      ? round2(baseCost * 0.06)
      : 0;

    itemBreakdowns.push({
      itemId: item.id,
      name: item.name,
      category: item.category,
      dailyRateAtCalculation: item.dailyRate,
      baseCost,
      insuranceCost,
      lineTotal: round2(baseCost + insuranceCost)
    });
  }

  if (errors.length > 0) {
    return { errors };
  }

  const subtotal = round2(itemBreakdowns.reduce((sum, item) => sum + item.baseCost, 0));
  const discountRate = getDiscountRate(rentalDays);
  const discountAmount = round2(subtotal * discountRate);
  const postDiscountSubtotal = round2(subtotal - discountAmount);
  const insuranceTotal = round2(itemBreakdowns.reduce((sum, item) => sum + item.insuranceCost, 0));
  const taxableAmount = round2(postDiscountSubtotal + insuranceTotal);
  const taxAmount = round2(taxableAmount * SALES_TAX_RATE);
  const total = round2(taxableAmount + taxAmount);

  const snapshot: RentalSnapshot = {
    rentalId: crypto.randomUUID(),
    location: request.location,
    timeZone,
    startDate: request.startDate,
    returnDate: request.returnDate,
    rentalDays,
    itemsBreakdown: itemBreakdowns,
    subtotal,
    discountRate,
    discountAmount,
    postDiscountSubtotal,
    insuranceTotal,
    taxRate: SALES_TAX_RATE,
    taxAmount,
    total,
    createdAt: new Date().toISOString()
  };

  return { snapshot };
}
