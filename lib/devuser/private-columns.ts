/**
 * Columns of a `devuser` row that must never be sent to the browser, even to
 * the profile owner. The legacy PIN columns are dropped in the database, but
 * keep stripping them so an older schema cannot leak them.
 */
const PRIVATE_COLUMNS = ['login_pin_hash', 'login_pin_salt'] as const;

export function stripPrivateColumns<T extends Record<string, unknown>>(row: T): Omit<T, (typeof PRIVATE_COLUMNS)[number]> {
  const copy: Record<string, unknown> = { ...row };
  for (const column of PRIVATE_COLUMNS) delete copy[column];
  return copy as Omit<T, (typeof PRIVATE_COLUMNS)[number]>;
}
