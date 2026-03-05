import { RentalSnapshot } from "../types.js";

const rentalsStore = new Map<string, RentalSnapshot>();

export function saveRental(snapshot: RentalSnapshot): void {
  rentalsStore.set(snapshot.rentalId, snapshot);
}

export function getLastRental(): RentalSnapshot | undefined {
  return Array.from(rentalsStore.values()).at(-1);
}

export function getPreviousRental(): RentalSnapshot | undefined {
  const rentals = Array.from(rentalsStore.values());
  return rentals.at(-2);
}

export function getRentalById(rentalId: string): RentalSnapshot | undefined {
  return rentalsStore.get(rentalId);
}
