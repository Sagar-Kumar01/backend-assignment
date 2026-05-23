/**
 * Product Routes
 *
 * POST /products          — Create a new product
 * GET  /products          — List products (paginated, summary only)
 * GET  /products/:id      — Get full product detail
 * POST /products/:id/media — Append media URLs to a product
 */

import { Router } from "express";
import {
  createProduct,
  listProducts,
  getProduct,
  addMedia,
} from "../controllers/productController.js";

const router = Router();

router.post("/", createProduct);
router.get("/", listProducts);
router.get("/:id", getProduct);
router.post("/:id/media", addMedia);

export default router;
