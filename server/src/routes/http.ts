import express from "express";
import { ApiError } from "../types.js";

export function sendBadRequest(res: express.Response, message: string, details?: string[]): void {
  const payload: ApiError = { error: message };
  if (details && details.length > 0) payload.details = details;
  res.status(400).json(payload);
}
