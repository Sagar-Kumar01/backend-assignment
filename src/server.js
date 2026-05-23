/**
 * Server Entry Point
 *
 * Sets up Express with JSON parsing, mounts all route modules,
 * and starts listening on the configured port.
 */

import express from "express";
import requestRoutes from "./routes/requestRoutes.js";
import productRoutes from "./routes/productRoutes.js";

const app = express();
const PORT = process.env.PORT ?? 3000;


app.use(express.json());


app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", uptime: process.uptime() });
});


app.use("/", requestRoutes);       // POST /request, GET /stats
app.use("/products", productRoutes); // POST /products, GET /products, etc.

//404 fallback 
app.use((_req, res) => {
  res.status(404).json({ error: "Not Found", message: "Route not found" });
});


app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`   Health check:  GET  /health`);
  console.log(`   Rate-limit:    POST /request`);
  console.log(`   Stats:         GET  /stats`);
  console.log(`   Products:      POST /products`);
  console.log(`   Product list:  GET  /products`);
  console.log(`   Product detail: GET /products/:id`);
  console.log(`   Add media:     POST /products/:id/media`);
});

export default app;
