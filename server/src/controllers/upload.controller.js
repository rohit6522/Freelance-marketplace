import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { uploadBuffer, uploadFromUrl } from "../services/upload.service.js";

const IMAGE_PURPOSES = {
  gig: { folder: "gigs", transformation: [{ width: 1600, height: 1000, crop: "limit" }] },
  portfolio: { folder: "portfolio", transformation: [{ width: 1600, height: 1000, crop: "limit" }] },
};

// POST /api/uploads/image?purpose=gig|portfolio   (multipart field: image)
export const uploadImageFile = asyncHandler(async (req, res) => {
  const cfg = IMAGE_PURPOSES[req.query.purpose];
  const result = await uploadBuffer(req.file.buffer, {
    folder: `${cfg.folder}/${req.user._id}`,
    transformation: cfg.transformation,
  });
  res.status(201).json({ success: true, image: { url: result.secure_url, publicId: result.public_id } });
});

// POST /api/uploads/image-url   { url, purpose }
export const uploadImageUrl = asyncHandler(async (req, res) => {
  const { url, purpose = "gig" } = req.body;
  if (!url || typeof url !== "string" || !/^https?:\/\//i.test(url.trim())) {
    throw new ApiError(400, "Please provide a valid image URL starting with http:// or https://");
  }
  const cleanUrl = url.trim();
  const cfg = IMAGE_PURPOSES[purpose] || IMAGE_PURPOSES.gig;
  try {
    const result = await uploadFromUrl(cleanUrl, {
      folder: `${cfg.folder}/${req.user._id}`,
      transformation: cfg.transformation,
    });
    res.status(201).json({
      success: true,
      image: { url: result.secure_url, publicId: result.public_id || null },
    });
  } catch (err) {
    throw new ApiError(400, `Failed to fetch image from URL: ${err.message || "Invalid or unreachable image link"}`);
  }
});

// POST /api/uploads/file   (multipart field: file) - deliveries and order attachments
export const uploadDeliverableFile = asyncHandler(async (req, res) => {
  const isImage = req.file.mimetype.startsWith("image/");
  const result = await uploadBuffer(req.file.buffer, {
    folder: "files",
    resourceType: isImage ? "image" : "raw",
  });
  res.status(201).json({
    success: true,
    file: {
      url: result.secure_url,
      publicId: result.public_id,
      name: req.file.originalname.slice(0, 200),
      size: req.file.size,
    },
  });
});