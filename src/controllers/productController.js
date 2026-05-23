
import * as productModel from "../models/Product.js";
import {
  validateProductCreate,
  validateMediaAppend,
} from "../utils/validators.js";

// Pagination defaults
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_OFFSET = 0;


//Create a new product with optional media URLs.

export const createProduct = (req, res) => {
  // Step 1: Validate the request body
  const validation = validateProductCreate(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      error: "Bad Request",
      messages: validation.errors,
    });
  }

  const { name, sku, image_urls = [], video_urls = [] } = req.body;

  // Step 2: Check for duplicate SKU
  if (productModel.skuExists(sku)) {
    return res.status(409).json({
      error: "Conflict",
      message: `A product with SKU "${sku}" already exists`,
    });
  }

  // Step 3: Create the product
  const product = productModel.create({
    name,
    sku,
    imageUrls: image_urls,
    videoUrls: video_urls,
  });

  return res.status(201).json({
    status: "created",
    data: product,
  });
};


//List products with pagination. Returns summary data only (no full URL arrays).

export const listProducts = (req, res) => {
  let limit = parseInt(req.query.limit, 10);
  let offset = parseInt(req.query.offset, 10);

  if (isNaN(limit) || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  if (isNaN(offset) || offset < 0) offset = DEFAULT_OFFSET;

  const result = productModel.list(limit, offset);

  return res.status(200).json(result);
};


//Get full product detail including all media URLs.

export const getProduct = (req, res) => {
  const product = productModel.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      error: "Not Found",
      message: `Product with id "${req.params.id}" not found`,
    });
  }

  return res.status(200).json({ data: product });
};


//Append media URLs to an existing product.

export const addMedia = (req, res) => {
  const { id } = req.params;

  // Step 1: Check if product exists
  if (!productModel.exists(id)) {
    return res.status(404).json({
      error: "Not Found",
      message: `Product with id "${id}" not found`,
    });
  }

  // Step 2: Validate the media body
  const validation = validateMediaAppend(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      error: "Bad Request",
      messages: validation.errors,
    });
  }

  // Step 3: Append the media URLs
  const { image_urls = [], video_urls = [] } = req.body;
  const updated = productModel.addMedia(id, {
    imageUrls: image_urls,
    videoUrls: video_urls,
  });

  return res.status(200).json({
    status: "updated",
    data: updated,
  });
};
