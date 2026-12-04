export type FeeMap = Readonly<Record<number, number | null>>;
// Interne Preis-Schlüssel 9–12; die Zugehörigkeitskürzel bleiben 1–8.
export const PTO25_MEMBER_FEE = 9;
export const PTO25_STUDENT_FEE = 10;
export const LEB25_MEMBER_FEE = 11;
export const LEB25_STUDENT_FEE = 12;
export const FEE_KEYS = [1,2,3,4,5,6,7,8,PTO25_MEMBER_FEE,PTO25_STUDENT_FEE,LEB25_MEMBER_FEE,LEB25_STUDENT_FEE] as const;
export function feeKey(code: number | null, program: string): number | null {
  const normalized = program.trim().toUpperCase();
  if (normalized === 'PTO25') {
    if (code === 1) return PTO25_MEMBER_FEE;
    if (code === 4) return PTO25_STUDENT_FEE;
  }
  if (normalized === 'LEB25') {
    if (code === 1) return LEB25_MEMBER_FEE;
    if (code === 4) return LEB25_STUDENT_FEE;
  }
  return code;
}
export const toCents = (n: number) => Math.round(n * 100);
export function feeFor(fees: FeeMap | null, code: number | null): number | null {
  return fees === null || code === null ? null : fees[code] ?? null;
}
export function feeTotal(fees: FeeMap | null, codes: (number | null)[]) {
  let cents = 0, missing = 0;
  for (const code of codes) {
    const amount = feeFor(fees, code);
    if (amount === null) missing++;
    else cents += toCents(amount);
  }
  return { amount: cents / 100, missing };
}
// Nur bestätigte Zahlungen zählen zur Sollsumme, unabhängig vom eingetragenen Istbetrag.
export function paidFeeTotal(fees: FeeMap | null, rows: readonly {paid:boolean;code:number|null;program:string}[]) {
  const codes = rows.filter(r => r.paid === true).map(r => feeKey(r.code, r.program));
  return {...feeTotal(fees, codes), count: codes.length};
}
export function amountMismatch(actual: number | null, expected: number | null) {
  return actual !== null && expected !== null && toCents(actual) !== toCents(expected);
}
export function parseFee(raw: string): number | null {
  const s = raw.trim().replace(',', '.');
  if (s === '') return null;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s)) throw Error('Bitte einen nichtnegativen Betrag mit maximal zwei Nachkommastellen eingeben.');
  return Number(s);
}
