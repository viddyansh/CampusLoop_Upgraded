const MIGRATION_KEY = 'campusloop-data-migration-version'
const CURRENT_MIGRATION_VERSION = 2

const obsoleteDemoKeys = [
  'campusloop-products',
  'campusloop-demo-session',
  'campusloop-demo-admin',
  'campusloop-demo-bookings',
  'campusloop-demo-messages',
  'campusloop-demo-settings',
  'campusloop-wishlist',
]

export function migrateObsoleteDemoData() {
  const savedVersion = Number(window.localStorage.getItem(MIGRATION_KEY) ?? 0)
  if (savedVersion >= CURRENT_MIGRATION_VERSION) return

  obsoleteDemoKeys.forEach((key) => window.localStorage.removeItem(key))
  window.localStorage.setItem(MIGRATION_KEY, String(CURRENT_MIGRATION_VERSION))
}
