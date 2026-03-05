import { CatalogItem } from "../types.js";

const initialCatalog: CatalogItem[] = [
  { id: "cam-sony-a7iv", name: "Sony A7 IV", category: "Camera", dailyRate: 95 },
  { id: "cam-canon-r5", name: "Canon EOS R5", category: "Camera", dailyRate: 120 },
  { id: "lens-canon-24-70", name: "Canon 24-70mm f/2.8", category: "Lens", dailyRate: 45 },
  { id: "lens-sony-85", name: "Sony 85mm f/1.4", category: "Lens", dailyRate: 40 },
  { id: "light-profoto-b10", name: "Profoto B10", category: "Lighting", dailyRate: 55 },
  { id: "light-aputure-600d", name: "Aputure 600d", category: "Lighting", dailyRate: 65 },
  { id: "audio-mkh416", name: "Sennheiser MKH416", category: "Audio", dailyRate: 38 },
  { id: "audio-rode-go2", name: "Rode Wireless GO II", category: "Audio", dailyRate: 25 },
  { id: "acc-tripod", name: "Carbon Fiber Tripod", category: "Accessories", dailyRate: 18 },
  { id: "acc-gimbal", name: "DJI RS 4 Gimbal", category: "Accessories", dailyRate: 32 },
  { id: "acc-monitor", name: "7\" On-Camera Monitor", category: "Accessories", dailyRate: 22 }
];

const catalogStore = new Map(initialCatalog.map((item) => [item.id, item]));

export function listCatalog(): CatalogItem[] {
  return Array.from(catalogStore.values());
}

export function getCatalogItem(itemId: string): CatalogItem | undefined {
  return catalogStore.get(itemId);
}

export function updateCatalogRate(itemId: string, dailyRate: number): CatalogItem | null {
  const item = catalogStore.get(itemId);
  if (!item) {
    return null;
  }

  const updated = { ...item, dailyRate };
  catalogStore.set(itemId, updated);
  return updated;
}
