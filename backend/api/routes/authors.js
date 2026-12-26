const express = require("express");
const mongoose = require("mongoose");
const Author = require("../models/Author");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const EDITABLE_FIELDS = ["name", "email", "major", "year", "bio", "photo", "contribution", "pages", "order"];
const PUBLIC_FIELDS = "name email major year bio photo contribution pages order";

const isId = (value) => mongoose.isValidObjectId(value);

// Express 5 leaves req.body undefined when no JSON body is sent.
function pick(body = {}, fields) {
  const out = {};
  for (const field of fields) {
    if (body[field] !== undefined) out[field] = body[field];
  }
  return out;
}

function validationMessage(err) {
  return Object.values(err.errors)
    .map((e) => (e.name === "CastError" ? `Enter a valid ${e.path}` : e.message).replace(/\.$/, ""))
    .join(". ");
}

// Turns Mongoose errors into 400/409 responses; anything else is a real 500.
function sendError(res, err) {
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: validationMessage(err) });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "An author with this email already exists" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Try again." });
}

async function findAuthor(req, res) {
  const author = isId(req.params.id) ? await Author.findById(req.params.id) : null;
  if (!author) res.status(404).json({ message: "Author not found" });
  return author;
}

// GET /api/authors - the project team in display order (About & FAQ page). Public.
router.get("/", async (req, res) => {
  const authors = await Author.find().sort({ order: 1, createdAt: 1 }).select(PUBLIC_FIELDS).lean();
  res.json(authors);
});

// POST /api/authors - add a team member (admin only).
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const author = await Author.create(pick(req.body, EDITABLE_FIELDS));
    res.status(201).json(author);
  } catch (err) {
    sendError(res, err);
  }
});

// PUT /api/authors/:id - edit a team member's details (admin only).
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  const changes = pick(req.body, EDITABLE_FIELDS);
  if (!Object.keys(changes).length) {
    return res.status(400).json({ message: `Send at least one field to change: ${EDITABLE_FIELDS.join(", ")}` });
  }

  const author = await findAuthor(req, res);
  if (!author) return;

  try {
    author.set(changes);
    await author.save();
    res.json(author);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE /api/authors/:id - remove a team member (admin only).
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const author = await findAuthor(req, res);
  if (!author) return;

  await author.deleteOne();
  res.status(204).end();
});

module.exports = router;
