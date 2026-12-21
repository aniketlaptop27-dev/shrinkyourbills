export function usd(n: number): string {
  const abs = Math.abs(n);
  const digits = abs > 0 && abs < 10 ? 2 : 0;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}
