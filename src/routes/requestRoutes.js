/**
 * Request Routes
 *
 * POST /request  — Submit a rate-limited request
 * GET  /stats    — View per-user rate limit statistics
 */

import { Router } from "express";
import { createRequest, getStats } from "../controllers/requestController.js";

const router = Router();

router.post("/request", createRequest);
router.get("/stats", getStats);

export default router;
