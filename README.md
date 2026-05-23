# Source Asia — Backend Assignment

A Node.js + Express HTTP service with two parts:

1. **Rate-Limited API** — Accept/reject requests with per-user rate limiting
2. **Product Catalog** — CRUD for products with media URL management

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or start with auto-reload (development)
npm run dev
```

Server runs on **http://localhost:3000** by default. Set `PORT` environment variable to change it.

---

## Part 1 — Rate-Limited API

### POST /request

Submit a request. Rate-limited to **5 requests per user per minute**.

```bash
curl -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d '{"user_id": "alice", "payload": {"action": "click", "page": "/home"}}'
```

**Success (201):**
```json
{
  "status": "accepted",
  "data": {
    "user_id": "alice",
    "payload": {"action": "click", "page": "/home"},
    "accepted_at": "2025-01-01T10:00:00.000Z"
  }
}
```

**Rate limited (429):**
```json
{
  "error": "Rate limit exceeded",
  "message": "Maximum 5 requests per minute for user \"alice\". Try again in 45s.",
  "retry_after_seconds": 45
}
```

**Bad request (400):**
```json
{
  "error": "Bad Request",
  "messages": ["user_id is required"]
}
```

### GET /stats

Returns per-user rate limit statistics.

```bash
curl http://localhost:3000/stats
```

**Response:**
```json
{
  "users": {
    "alice": {
      "accepted_current_window": 3,
      "rejected_total": 1
    },
    "bob": {
      "accepted_current_window": 0,
      "rejected_total": 0
    }
  }
}
```

- `accepted_current_window` — number of accepted requests in the current 1-minute window
- `rejected_total` — cumulative number of rejected requests (across all time)

### Rate Limiting Approach

I used a **fixed 1-minute window** approach:

- Each user has an array of timestamps (one per accepted request)
- On each new request, timestamps older than 1 minute are removed
- If fewer than 5 timestamps remain → **accept** (add new timestamp)
- If 5 or more → **reject** with 429 and `Retry-After` header

**Concurrency safety:** To prevent race conditions when multiple requests arrive simultaneously for the same user, I use a per-user promise chain. Each request waits for the previous one to finish before checking the rate limit. This ensures we never accept more than 5 per window.

---

## Part 2 — Product Catalog

### POST /products

Create a new product.

```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Widget A",
    "sku": "SKU-001",
    "image_urls": [
      "https://cdn.example.com/products/sku-001/img-1.jpg",
      "https://cdn.example.com/products/sku-001/img-2.jpg"
    ],
    "video_urls": [
      "https://cdn.example.com/products/sku-001/demo.mp4"
    ]
  }'
```

**Success (201):**
```json
{
  "status": "created",
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Widget A",
    "sku": "SKU-001",
    "image_urls": ["https://cdn.example.com/products/sku-001/img-1.jpg", "..."],
    "video_urls": ["https://cdn.example.com/products/sku-001/demo.mp4"],
    "created_at": "2025-01-01T10:00:00.000Z"
  }
}
```

**Duplicate SKU (409):**
```json
{
  "error": "Conflict",
  "message": "A product with SKU \"SKU-001\" already exists"
}
```

### GET /products

List products with pagination. **Does NOT return full URL arrays** — returns counts and thumbnail instead.

```bash
# Default: limit=20, offset=0
curl http://localhost:3000/products

# Custom pagination
curl "http://localhost:3000/products?limit=10&offset=20"
```

**Response:**
```json
{
  "products": [
    {
      "id": "a1b2c3d4-...",
      "name": "Widget A",
      "sku": "SKU-001",
      "image_count": 2,
      "video_count": 1,
      "thumbnail_url": "https://cdn.example.com/products/sku-001/img-1.jpg",
      "created_at": "2025-01-01T10:00:00.000Z"
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```

**Pagination:**
| Parameter | Default | Max | Description |
|---|---|---|---|
| `limit` | 20 | 100 | Number of products per page |
| `offset` | 0 | — | Number of products to skip |

### GET /products/:id

Get full product detail including **all** image and video URLs.

```bash
curl http://localhost:3000/products/a1b2c3d4-...
```

**Response (200):**
```json
{
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Widget A",
    "sku": "SKU-001",
    "image_urls": ["https://cdn.example.com/img-1.jpg", "https://cdn.example.com/img-2.jpg"],
    "video_urls": ["https://cdn.example.com/demo.mp4"],
    "image_count": 2,
    "video_count": 1,
    "created_at": "2025-01-01T10:00:00.000Z"
  }
}
```

**Not found (404):**
```json
{
  "error": "Not Found",
  "message": "Product with id \"xyz\" not found"
}
```

### POST /products/:id/media

Append media URLs to an existing product. At least one of `image_urls` or `video_urls` is required.

```bash
curl -X POST http://localhost:3000/products/a1b2c3d4-.../media \
  -H "Content-Type: application/json" \
  -d '{
    "image_urls": ["https://cdn.example.com/products/sku-001/img-3.jpg"]
  }'
```

**Success (200):** Returns the updated full product.

### Validation Rules

| Rule | Detail |
|---|---|
| `name` | Required, non-empty string |
| `sku` | Required, non-empty string, must be unique |
| URL format | Must start with `http://` or `https://` |
| URL length | Maximum 2048 characters |
| URLs per array | Maximum 20 per request (per `image_urls` and `video_urls` separately) |

---

## Data Model

Products and media are stored in **separate Maps** for performance:

```
productsMap  →  Map<id, { id, name, sku, createdAt }>
mediaMap     →  Map<id, { imageUrls: string[], videoUrls: string[] }>
skuIndex     →  Map<sku, id>
productOrder →  id[]
```

### Why separate maps?

- **List endpoint (`GET /products`)** only reads from `productsMap` + counts from `mediaMap`. It never loads the actual URL arrays.
- **Detail endpoint (`GET /products/:id`)** merges both maps to build the full response with all URLs.
- With 1,000 products × 10 images each = 10,000 URLs. The list endpoint never touches those 10,000 strings — it just returns `image_count: 10`.

### What would change with PostgreSQL + CDN

In production with a real database:

- **Products table**: `id`, `name`, `sku`, `created_at` — with a unique index on `sku`
- **Media table**: `id`, `product_id`, `type` (image/video), `url`, `position` — foreign key to products
- **List query**: `SELECT p.*, COUNT(m.id) FROM products p LEFT JOIN media m ON ... GROUP BY p.id LIMIT 20` — one query, no URL data loaded
- **Detail query**: `SELECT * FROM products WHERE id = ?` + `SELECT * FROM media WHERE product_id = ?`
- **CDN**: URLs would point to a real CDN (CloudFront, Cloudflare). Images would be uploaded to S3 first, then the CDN URL stored in the database.

---

## Seed Script

To test performance with many products:

```bash
npm run seed
```

This creates 1,000 products with 10 images each (10,000 URLs total). Then try:

```bash
curl "http://localhost:3000/products?limit=20"
```

The response should be fast because the list endpoint never loads the URL arrays.

---

## Production Limitations

- **In-memory storage**: All data is lost on server restart. In production, use PostgreSQL or MongoDB.
- **Single instance**: Rate limiting state is per-process. With multiple server instances behind a load balancer, you'd need Redis for shared rate limit state.
- **No authentication**: No API keys or JWT tokens. In production, add auth middleware.
- **No input sanitization**: URLs are stored as-is. In production, sanitize against XSS.

---

## Project Structure

```
src/
├── server.js                 # Express app setup and startup
├── routes/
│   ├── requestRoutes.js      # POST /request, GET /stats
│   └── productRoutes.js      # Product CRUD routes
├── controllers/
│   ├── requestController.js  # Rate limit logic handler
│   └── productController.js  # Product logic handler
├── models/
│   ├── RateLimit.js          # Per-user rate limiting with concurrency safety
│   ├── Request.js            # Accepted request storage
│   └── Product.js            # Product + media storage (separate maps)
└── utils/
    └── validators.js         # Input validation for all endpoints
scripts/
└── seed.js                   # Create 1,000 test products
```

## AI Tools Used

AI tools were used to understand the problem statement and writing documantation.
