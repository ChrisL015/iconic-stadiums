const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const Stadium = require("../models/Stadium");
const QuizQuestion = require("../models/QuizQuestion");
const Image = require("../models/Image");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const LEAGUES = ["NFL", "MLB", "MLS"];
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

// Only these can be set by a request (not _id or timestamps).
// image is not here: it comes from the uploaded file when the stadium is created
// and can't be changed afterwards.
const FIELDS = ["name", "team", "city", "league", "capacity", "yearBuilt", "description", "rank"];

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Keeps the file in memory only, so it can be checked before anything is saved
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 12, fieldSize: 10 * 1024 },
});

// _id breaks ties so pagination stays stable
const SORTS = {
  name: { name: 1, _id: 1 },
  capacityAsc: { capacity: 1, _id: 1 },
  capacityDesc: { capacity: -1, _id: 1 },
  yearAsc: { yearBuilt: 1, _id: 1 },
  yearDesc: { yearBuilt: -1, _id: 1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
};

const pickFields = (body = {}) =>
  Object.fromEntries(FIELDS.filter((f) => Object.hasOwn(body, f)).map((f) => [f, body[f]]));

const validationErrors = (err) =>
  Object.fromEntries(
    Object.values(err.errors).map((e) => [e.path, e.name === "CastError" ? `Invalid ${e.path}` : e.message])
  );

// Decides the image type from the file's first bytes, not from its name or the type the browser claims
function detectImageType(buffer) {
  if (buffer.length > 12 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { contentType: "image/jpeg", ext: "jpg" };
  }
  if (buffer.length > 12 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { contentType: "image/png", ext: "png" };
  }
  if (buffer.length > 12 && buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") {
    return { contentType: "image/webp", ext: "webp" };
  }
  return null;
}

// "../Big Game!.PNG" becomes "big-game", then a random suffix keeps every name unique
function makeImageFilename(originalName = "", ext) {
  const base =
    originalName
      .replace(/\.[^.]*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "image";
  return `${base}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
}

// Reads an optional "image" file from a multipart request. JSON requests pass straight through.
// Upload problems (too big, wrong field) become normal JSON responses.
function receiveImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "Image must be 2 MB or smaller" });
      }
      return res.status(400).json({ message: 'Send the stadium details and one image in the "image" field' });
    }
    next(err);
  });
}

// Turns expected save errors into responses; anything else goes to the error handler
function sendSaveError(err, res) {
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed", errors: validationErrors(err) });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "A stadium with this name already exists" });
  }
  throw err;
}

// GET /api/stadiums?league=NFL&search=field&sort=capacityDesc&page=1&limit=9
router.get("/", async (req, res) => {
  const { league, search, sort = "name" } = req.query;
  const filter = {};

  if (league) {
    const value = String(league).toUpperCase();
    if (!LEAGUES.includes(value)) {
      return res.status(400).json({ message: "League must be NFL, MLB, or MLS" });
    }
    filter.league = value;
  }

  if (typeof search === "string" && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), "i");
    filter.$or = [{ name: regex }, { team: regex }, { city: regex }];
  }

  if (typeof sort !== "string" || !Object.hasOwn(SORTS, sort)) {
    return res.status(400).json({ message: `Sort must be one of: ${Object.keys(SORTS).join(", ")}` });
  }

  const page = Math.min(toPositiveInt(req.query.page, 1), 10000);
  const limit = Math.min(toPositiveInt(req.query.limit, 9), 100);

  const [stadiums, total] = await Promise.all([
    Stadium.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Stadium.countDocuments(filter),
  ]);

  res.json({ stadiums, total, page, totalPages: Math.ceil(total / limit) });
});

// GET /api/stadiums/featured (must stay above /:id)
router.get("/featured", async (req, res) => {
  const count = await Stadium.countDocuments();
  if (!count) {
    return res.status(404).json({ message: "No stadiums found" });
  }
  // Same stadium all day, changes at midnight UTC
  const day = Math.floor(Date.now() / 86_400_000);
  const stadium = await Stadium.findOne().sort({ _id: 1 }).skip(day % count);
  res.json(stadium);
});

// GET /api/stadiums/counts (must stay above /:id)
router.get("/counts", async (req, res) => {
  const groups = await Stadium.aggregate([{ $group: { _id: "$league", count: { $sum: 1 } } }]);
  // Start every league at 0 so empty leagues are still included
  const counts = Object.fromEntries(LEAGUES.map((league) => [league, 0]));
  for (const { _id, count } of groups) counts[_id] = count;
  res.json(counts);
});

// GET /api/stadiums/:id
router.get("/:id", async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid stadium id" });
  }
  const stadium = await Stadium.findById(req.params.id);
  if (!stadium) {
    return res.status(404).json({ message: "Stadium not found" });
  }
  res.json(stadium);
});

// POST /api/stadiums (admin). multipart/form-data: the stadium fields plus one JPEG, PNG or WebP
// file in the "image" field (up to 2 MB). The file is stored with the stadium.
router.post("/", requireAuth, requireAdmin, receiveImage, async (req, res) => {
  const stadium = new Stadium(pickFields(req.body));

  let imageError = "";
  let type = null;
  let filename = null; // the name the image is stored under in the Image collection
  if (!req.file) {
    imageError = "Image is required";
  } else if (!(type = detectImageType(req.file.buffer))) {
    imageError = "Image must be a JPEG, PNG, or WebP file";
  } else {
    filename = makeImageFilename(req.file.originalname, type.ext);
    stadium.image = `/assets/images/${filename}`; // the stadium keeps the path the image is served from
  }

  // Check everything before saving anything, so a bad request leaves no stray image behind
  let errors = {};
  try {
    await stadium.validate();
  } catch (err) {
    if (err.name !== "ValidationError") throw err;
    errors = validationErrors(err);
  }
  if (imageError) errors.image = imageError;
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: "Validation failed", errors });
  }

  await Image.create({ filename, contentType: type.contentType, data: req.file.buffer });
  try {
    await stadium.save();
    res.status(201).json(stadium);
  } catch (err) {
    await Image.deleteOne({ filename }); // e.g. duplicate name: don't keep the picture
    sendSaveError(err, res);
  }
});

// PUT /api/stadiums/:id (admin). Only the fields sent are changed. The image is not editable
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid stadium id" });
  }
  const updates = pickFields(req.body);
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No stadium fields to update" });
  }
  const stadium = await Stadium.findById(req.params.id);
  if (!stadium) {
    return res.status(404).json({ message: "Stadium not found" });
  }
  try {
    stadium.set(updates);
    await stadium.save(); // save() runs all schema validators
    res.json(stadium);
  } catch (err) {
    sendSaveError(err, res);
  }
});

// DELETE /api/stadiums/:id (admin)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid stadium id" });
  }
  const stadium = await Stadium.findByIdAndDelete(req.params.id);
  if (!stadium) {
    return res.status(404).json({ message: "Stadium not found" });
  }
  // Its quiz questions would no longer have an answer
  await QuizQuestion.deleteMany({ stadium: stadium._id });
  // Its picture too, unless another stadium still uses it
  const file = /^https?:\/\//i.test(stadium.image) ? null : stadium.image.replace(/^.*\//, "");
  if (file && !(await Stadium.exists({ image: stadium.image }))) {
    await Image.deleteOne({ filename: file });
  }
  res.json({ message: "Stadium deleted", id: stadium._id });
});

module.exports = router;
