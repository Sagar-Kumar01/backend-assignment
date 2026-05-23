

const MAX_REQUESTS = 5;
const WINDOW_MS = 60_000; // 1 minute in milliseconds


const users = new Map();

// Lock chain per user to handle concurrent requests safely
const locks = new Map();


// Remove timestamps that are older than the 1-minute window.
function pruneOld(timestamps, now) {
  const cutoff = now - WINDOW_MS;
  return timestamps.filter((t) => t > cutoff);
}


// Get user data, or create a new entry if first time.
function getUser(userId) {
  if (!users.has(userId)) {
    users.set(userId, { timestamps: [], rejectedCount: 0 });
  }
  return users.get(userId);
}


// Returns { accepted: true } or { accepted: false, retryAfterMs }.

export function tryAccept(userId) {
  // Chain this request after any pending request for the same user
  const previous = locks.get(userId) || Promise.resolve();

  const current = previous.then(() => {
    const now = Date.now();
    const user = getUser(userId);

    // Clean out old timestamps
    user.timestamps = pruneOld(user.timestamps, now);

    // Under the limit? Accept it
    if (user.timestamps.length < MAX_REQUESTS) {
      user.timestamps.push(now);
      return { accepted: true };
    }

    // Over the limit — rejected
    user.rejectedCount += 1;
    const oldest = user.timestamps[0];
    const retryAfterMs = oldest + WINDOW_MS - now;

    return { accepted: false, retryAfterMs };
  });

  // Save the chain so the next request waits for this one
  locks.set(userId, current.catch(() => { }));

  return current;
}


//Get stats for all users.

export function getStats() {
  const now = Date.now();
  const result = {};

  for (const [userId, data] of users) {
    const active = pruneOld(data.timestamps, now);
    result[userId] = {
      accepted_current_window: active.length,
      rejected_total: data.rejectedCount,
    };
  }

  return { users: result };
}
