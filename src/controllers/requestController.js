

import { tryAccept, getStats as getRateLimitStats } from "../models/RateLimit.js";
import { save as saveRequest } from "../models/Request.js";
import { validateRequestBody } from "../utils/validators.js";


export const createRequest = async (req, res) => {
  // Step 1: Validate the request body
  const validation = validateRequestBody(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      error: "Bad Request",
      messages: validation.errors,
    });
  }

  const { user_id, payload } = req.body;

  // Step 2: Check rate limit
  const result = await tryAccept(user_id);

  if (!result.accepted) {
    const retryAfter = Math.ceil(result.retryAfterMs / 1000);

    res.set("Retry-After", String(retryAfter));

    return res.status(429).json({
      error: "Rate limit exceeded",
      message: `Maximum 5 requests per minute for user "${user_id}". Try again in ${retryAfter}s.`,
      retry_after_seconds: retryAfter,
    });
  }

  // Step 3: Save the accepted request
  const record = saveRequest(user_id, payload);

  return res.status(201).json({
    status: "accepted",
    data: record,
  });
};


//Return per-user rate limit statistics.

export const getStats = (_req, res) => {
  const stats = getRateLimitStats();
  return res.status(200).json(stats);
};
