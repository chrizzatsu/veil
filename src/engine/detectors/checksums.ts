const digitSum = (n: number): number => (n > 9 ? Math.floor(n / 10) + (n % 10) : n)

const letterNumber = (ch: string): string => String(ch.toUpperCase().charCodeAt(0) - 64).padStart(2, '0')

/** German health insurance number: one letter + 9 digits, last digit is a check digit. */
export function isKvnrValid(raw: string): boolean {
  const v = raw.replace(/\s/g, '').toUpperCase()
  if (!/^[A-Z]\d{9}$/.test(v)) return false
  const digits = [...letterNumber(v[0]), ...v.slice(1, 9)].map(Number)
  const sum = digits.reduce((acc, d, i) => acc + digitSum(d * (i % 2 === 0 ? 1 : 2)), 0)
  return sum % 10 === Number(v[9])
}

/** German tax ID (Steuer-ID, 11 digits): structure rules + ISO 7064 MOD 11,10. */
export function isSteuerIdValid(raw: string): boolean {
  const v = raw.replace(/[\s.-]/g, '')
  if (!/^[1-9]\d{10}$/.test(v)) return false
  const first = v.slice(0, 10)
  const counts = new Map<string, number>()
  for (const d of first) counts.set(d, (counts.get(d) ?? 0) + 1)
  const repeated = [...counts.entries()].filter(([, n]) => n > 1)
  if (repeated.length !== 1 || repeated[0][1] > 3) return false
  if (repeated[0][1] === 3 && new RegExp(`${repeated[0][0]}{3}`).test(first)) return false
  let product = 10
  for (const ch of first) {
    let sum = (Number(ch) + product) % 10
    if (sum === 0) sum = 10
    product = (sum * 2) % 11
  }
  const check = 11 - product === 10 ? 0 : 11 - product
  return check === Number(v[10])
}

const RV_WEIGHTS = [2, 1, 2, 5, 7, 1, 2, 1, 2, 1, 2, 1]

/** German social security number (Rentenversicherungsnummer): 2 digits, 6 birth digits, letter, 3 digits. */
export function isRvnrValid(raw: string): boolean {
  const v = raw.replace(/\s/g, '').toUpperCase()
  if (!/^\d{8}[A-Z]\d{3}$/.test(v)) return false
  const digits = [...v.slice(0, 8), ...letterNumber(v[8]), ...v.slice(9, 11)].map(Number)
  const sum = digits.reduce((acc, d, i) => acc + digitSum(d * RV_WEIGHTS[i]), 0)
  return sum % 10 === Number(v[11])
}
