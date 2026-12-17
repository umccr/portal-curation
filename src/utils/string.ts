/**
 * Get username from email (e.g. "test.name@example" → "Test Name")
 */
export function getUsername(email: string) {
  return email
    .split('@')[0]
    .split('.')
    .map((name) => name.charAt(0).toUpperCase() + name.slice(1))
    .join(' ');
}
