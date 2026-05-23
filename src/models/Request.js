//  Stores accepted request records in memory, grouped by user_id.
// Each record has the original payload and a timestamp.


// Store: userId -> [{ payload, acceptedAt }]
const store = new Map();

/**
 * Save an accepted request and return the stored record.
 */
export function save(userId, payload) {
  const acceptedAt = new Date().toISOString();

  if (!store.has(userId)) {
    store.set(userId, []);
  }

  store.get(userId).push({ payload, acceptedAt });

  return { user_id: userId, payload, accepted_at: acceptedAt };
}
