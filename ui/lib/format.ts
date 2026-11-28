/** Formatting helpers for the page. */

const EUR = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
});

export function eur(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? EUR.format(value) : "—";
}

export function percent(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${Math.round(value * 100)}%`
    : "refused";
}

export function when(iso: string | null | undefined): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export function bytes(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(0)} KB`;
  }
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

/** "supplier_bank_change" → "supplier bank change". */
export function words(value: string | null | undefined): string {
  return (value ?? "").replaceAll("_", " ");
}
