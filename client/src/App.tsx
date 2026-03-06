import { useEffect, useMemo, useState } from "react";

type LocationName = "New York" | "Los Angeles" | "London";
type Category = "Camera" | "Lens" | "Lighting" | "Audio" | "Accessories";
const INSURANCE_ELIGIBLE = new Set<Category>(["Camera", "Lens", "Lighting"]);

interface CatalogItem {
  id: string;
  name: string;
  category: Category;
  dailyRate: number;
}

interface ItemBreakdown {
  itemId: string;
  name: string;
  category: Category;
  dailyRateAtCalculation: number;
  baseCost: number;
  insuranceCost: number;
  lineTotal: number;
}

interface RentalSnapshot {
  rentalId: string;
  location: LocationName;
  timeZone: string;
  startDate: string;
  returnDate: string;
  rentalDays: number;
  itemsBreakdown: ItemBreakdown[];
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  postDiscountSubtotal: number;
  insuranceTotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  createdAt: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";
function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

function Pictogram({ itemId, category }: { itemId: string; category: Category }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8 };

  if (itemId.includes("tripod")) {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M12 3v4" />
        <path d="M7 21l5-14 5 14" />
        <path d="M4 21h16" />
      </svg>
    );
  }

  if (category === "Camera") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="3" y="7" width="18" height="12" rx="2" />
        <circle cx="12" cy="13" r="4" />
        <path d="M8 7l1.5-2h5L16 7" />
      </svg>
    );
  }

  if (category === "Lens") {
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1.5" />
      </svg>
    );
  }

  if (category === "Lighting") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="6" y="4" width="12" height="7" rx="1.5" />
        <path d="M12 11v10" />
        <path d="M9 21h6" />
        <path d="M12 13l-4 8" />
        <path d="M12 13l4 8" />
      </svg>
    );
  }

  if (category === "Audio") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="10" y="4" width="4" height="10" rx="2" />
        <path d="M7 10v1a5 5 0 0010 0v-1" />
        <path d="M12 16v4" />
        <path d="M9 20h6" />
      </svg>
    );
  }

  return (
    <svg {...common} aria-hidden="true">
      <rect x="4" y="5" width="16" height="12" rx="2" />
      <path d="M8 19h8" />
    </svg>
  );
}

function RentalView({ title, data }: { title: string; data: RentalSnapshot }) {
  return (
    <div className="breakdown-card">
      <h3>{title}</h3>
      <p className="meta">
        {data.location} ({data.timeZone}) | {data.startDate} to {data.returnDate} | {data.rentalDays} days
      </p>
      <p className="meta">Saved at: {new Date(data.createdAt).toLocaleString()}</p>

      <ul className="breakdown-list">
        {data.itemsBreakdown.map((item) => (
          <li key={`${title}-${item.itemId}`} className="breakdown-item">
            <div>
              <span className="item-title">
                <span className="pictogram"><Pictogram itemId={item.itemId} category={item.category} /></span>
                <strong>{item.name}</strong>
              </span>{" "}
              <span className="meta">({item.category})</span>
            </div>
            <div className="meta">Rate at calculation: {money(item.dailyRateAtCalculation)}/day</div>
            <div>Base: {money(item.baseCost)}</div>
            <div>Insurance: {money(item.insuranceCost)}</div>
            <div>
              <strong>Line Total: {money(item.lineTotal)}</strong>
            </div>
          </li>
        ))}
      </ul>

      <div className="totals">
        <div>Subtotal: {money(data.subtotal)}</div>
        <div>Discount ({(data.discountRate * 100).toFixed(0)}%): -{money(data.discountAmount)}</div>
        <div>Post-discount subtotal: {money(data.postDiscountSubtotal)}</div>
        <div>Insurance total: {money(data.insuranceTotal)}</div>
        <div>Tax ({(data.taxRate * 100).toFixed(3)}%): {money(data.taxAmount)}</div>
        <div>
          <strong>Total: {money(data.total)}</strong>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<string, { selected: boolean; insuranceSelected: boolean }>>({});
  const [location, setLocation] = useState<LocationName>("New York");
  const [startDate, setStartDate] = useState("2026-02-15");
  const [returnDate, setReturnDate] = useState("2026-02-16");
  const [currentResult, setCurrentResult] = useState<RentalSnapshot | null>(null);
  const [retrievedResult, setRetrievedResult] = useState<RentalSnapshot | null>(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadCatalog(): Promise<void> {
      try {
        const res = await fetch(`${API_BASE}/api/catalog`);
        if (!res.ok) throw new Error("Failed to load catalog");
        const data = (await res.json()) as { items: CatalogItem[] };
        setCatalog(data.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load catalog.");
      }
    }

    loadCatalog();
  }, []);

  const selectedItems = useMemo(
    () => catalog.filter((item) => selectedMap[item.id]?.selected),
    [catalog, selectedMap]
  );

  function toggleItemSelection(itemId: string): void {
    setSelectedMap((prev) => {
      const current = prev[itemId] ?? { selected: false, insuranceSelected: false };
      return {
        ...prev,
        [itemId]: { ...current, selected: !current.selected }
      };
    });
  }

  function toggleItemInsurance(itemId: string): void {
    setSelectedMap((prev) => {
      const current = prev[itemId] ?? { selected: true, insuranceSelected: false };
      return {
        ...prev,
        [itemId]: { ...current, insuranceSelected: !current.insuranceSelected }
      };
    });
  }

  async function calculate(): Promise<void> {
    setError("");
    setWarning("");
    setStatus("");
    setLoading(true);

    try {
      const items = selectedItems.map((item) => ({
        itemId: item.id,
        insuranceSelected: selectedMap[item.id]?.insuranceSelected ?? false
      }));

      const res = await fetch(`${API_BASE}/api/rentals/calculate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location, startDate, returnDate, items })
      });

      const body = await res.json();
      if (!res.ok) {
        const details = Array.isArray(body.details) ? ` ${body.details.join(" ")}` : "";
        throw new Error(`${body.error ?? "Calculation failed."}${details}`);
      }

      setCurrentResult(body as RentalSnapshot);
      setRetrievedResult(null);
      setStatus("Rental calculated and saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calculation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function retrieve(): Promise<void> {
    setError("");
    setWarning("");
    setStatus("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/rentals/previous`);
      const body = await res.json();
      if (!res.ok) {
        if (res.status === 404) {
          setRetrievedResult(null);
          setWarning(body.error ?? "No previous rental found.");
          return;
        }
        throw new Error(body.error ?? "Failed to retrieve rental.");
      }

      setRetrievedResult(body as RentalSnapshot);
      setStatus("Previous rental retrieved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retrieval failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">B&amp;H Photo Video</p>
        <h1>Rental Pricing Studio</h1>
        <p className="hero-sub">Select gear, set dates and location, calculate a snapshot, then compare it with your previous rental.</p>
        <div className="hero-chips">
          <span className="chip">Catalog: {catalog.length} items</span>
          <span className="chip">Selected: {selectedItems.length}</span>
          <span className="chip">Storage: In-memory snapshots</span>
        </div>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Rental Input</h2>

          <div className="form-row cols-3">
            <label>
              Location
              <select value={location} onChange={(e) => setLocation(e.target.value as LocationName)}>
                <option>New York</option>
                <option>Los Angeles</option>
                <option>London</option>
              </select>
            </label>

            <label>
              Start Date
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>

            <label>
              Return Date
              <input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
            </label>
          </div>

          <h3>Catalog</h3>
          <ul className="catalog-list">
            {catalog.map((item) => {
              const checked = selectedMap[item.id]?.selected ?? false;
              return (
                <li key={item.id} className="catalog-item">
                  <label className="inline">
                    <input type="checkbox" checked={checked} onChange={() => toggleItemSelection(item.id)} />
                    <span className="item-title">
                      <span className="pictogram"><Pictogram itemId={item.id} category={item.category} /></span>
                      <strong>{item.name}</strong>
                    </span>
                    <span className="meta">{item.category}</span>
                    <span>{money(item.dailyRate)}/day</span>
                  </label>
                </li>
              );
            })}
          </ul>

          <h3>Selected Items Insurance</h3>
          <ul className="selected-list">
            {selectedItems.length === 0 && <li className="meta">No items selected.</li>}
            {selectedItems.map((item) => {
              const insuranceChecked = selectedMap[item.id]?.insuranceSelected ?? false;
              const insuranceEligible = INSURANCE_ELIGIBLE.has(item.category);
              return (
                <li key={item.id} className="selected-item">
                  <div className="inline">
                    <span className="item-title">
                      <span className="pictogram"><Pictogram itemId={item.id} category={item.category} /></span>
                      <strong>{item.name}</strong>
                    </span>
                    <span className="meta">{item.category}</span>
                    <label className="inline">
                      <input
                        type="checkbox"
                        checked={insuranceChecked}
                        disabled={!insuranceEligible}
                        onChange={() => toggleItemInsurance(item.id)}
                      />
                      {insuranceEligible ? "Insurance" : "Insurance (not available)"}
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="primary-action">
            <button className="btn-primary" disabled={loading || selectedItems.length === 0} onClick={calculate}>
              Calculate &amp; Save Rental
            </button>
          </div>

          <div className="retrieve-block">
            <hr className="divider" />

            <h3>Retrieve Previous Rental</h3>
            <div className="inline">
              <button className="btn-ghost" disabled={loading} onClick={retrieve}>
                Retrieve Previous Rental
              </button>
            </div>
            <p className="meta">Retrieves the second most recently calculated rental from server memory.</p>
          </div>

          <div className="status-stack">
            {error && <p className="error">{error}</p>}
            {warning && <p className="warning">{warning}</p>}
            {status && <p className="success">{status}</p>}
          </div>
        </section>

        <section className="card results-card">
          <h2>Pricing Breakdown</h2>

          {!currentResult && !retrievedResult && <p className="meta">No calculation or retrieval yet.</p>}
          <div className="breakdown-grid">
            {retrievedResult && <RentalView title="Previous Rental" data={retrievedResult} />}
            {currentResult && <RentalView title="Current Calculation" data={currentResult} />}
          </div>
        </section>
      </div>
    </main>
  );
}

export default App;
