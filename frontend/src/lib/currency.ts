/** ₦25,000 — the registration fee is configured on the backend (REGISTRATION_FEE_NGN). */
export function formatNaira(amountNgn: number) {
  return `₦${amountNgn.toLocaleString("en-NG")}`;
}

/** Paystack reports amounts in kobo. */
export function formatKobo(amountKobo: number, currency: string) {
  const major = (amountKobo / 100).toLocaleString("en-NG");
  return currency === "NGN" ? `₦${major}` : `${major} ${currency}`;
}
