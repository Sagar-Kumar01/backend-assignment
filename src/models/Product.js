
//  Data structure:
//    productsMap  → Map<id, { id, name, sku, createdAt }>
//    mediaMap     → Map<id, { imageUrls: string[], videoUrls: string[] }>
//    skuIndex     → Map<sku, id>   (for duplicate check)
//    productOrder → id[]           (for pagination)


import { v4 as uuidv4 } from "uuid";

// Core product data 
const productsMap = new Map();

// Media stored separately
const mediaMap = new Map();

// SKU → id lookup for uniqueness check
const skuIndex = new Map();

// Insertion order for pagination
const productOrder = [];


// Check if a SKU already exists.

export function skuExists(sku) {
  return skuIndex.has(sku);
}

// Create a new product.
// Returns the full product object (used in the API response).

export function create({ name, sku, imageUrls = [], videoUrls = [] }) {
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  // Store core data (no URLs)
  productsMap.set(id, { id, name, sku, createdAt });

  // Store media separately
  mediaMap.set(id, {
    imageUrls: [...imageUrls],
    videoUrls: [...videoUrls],
  });

  // Update indexes
  skuIndex.set(sku, id);
  productOrder.push(id);

  return {
    id,
    name,
    sku,
    image_urls: imageUrls,
    video_urls: videoUrls,
    created_at: createdAt,
  };
}


// List products with pagination.
// Returns summary only — counts instead of full URL arrays.

export function list(limit, offset) {
  const total = productOrder.length;
  const pageIds = productOrder.slice(offset, offset + limit);

  const products = pageIds.map((id) => {
    const product = productsMap.get(id);
    const media = mediaMap.get(id);

    return {
      id: product.id,
      name: product.name,
      sku: product.sku,
      image_count: media.imageUrls.length,
      video_count: media.videoUrls.length,
      thumbnail_url: media.imageUrls[0] || null,
      created_at: product.createdAt,
    };
  });

  return { products, total, limit, offset };
}


// Get full product detail including ALL media URLs.
// This is only called for single-product detail view.

export function findById(id) {
  const product = productsMap.get(id);
  if (!product) return null;

  const media = mediaMap.get(id);

  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    image_urls: [...media.imageUrls],
    video_urls: [...media.videoUrls],
    image_count: media.imageUrls.length,
    video_count: media.videoUrls.length,
    created_at: product.createdAt,
  };
}


// Check if a product exists by id.

export function exists(id) {
  return productsMap.has(id);
}


// Append new media URLs to an existing product.
// Returns the updated full product.

export function addMedia(id, { imageUrls = [], videoUrls = [] }) {
  const media = mediaMap.get(id);

  media.imageUrls.push(...imageUrls);
  media.videoUrls.push(...videoUrls);

  return findById(id);
}
