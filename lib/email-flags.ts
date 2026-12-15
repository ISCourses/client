// Gmail addresses with 3+ dots or a "+" tag, a pattern common in spam sign-ups
// (Gmail ignores both, so one inbox can make many "different" accounts).
// Real people use these too, so this is only a flag for admins to review.
// Mirrors isSuspiciousEmail in the server's utils/emailIdentity.js.
export function isSuspiciousEmail(email: string): boolean {
  const value = (email || '').trim().toLowerCase()
  const at = value.lastIndexOf('@')
  if (at <= 0) return false
  const local = value.slice(0, at)
  const domain = value.slice(at + 1)
  if (domain !== 'gmail.com' && domain !== 'googlemail.com') return false
  const dots = (local.match(/\./g) || []).length
  return dots >= 3 || local.includes('+')
}
