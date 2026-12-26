const express = require("express");
const mongoose = require("mongoose");
const Faq = require("../models/Faq");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const EDITABLE_FIELDS = ["question", "answer", "order"];
const PUBLIC_FIELDS = "question answer order";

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
    return res.status(409).json({ message: "An FAQ with this question already exists" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Try again." });
}

async function findFaq(req, res) {
  const faq = isId(req.params.id) ? await Faq.findById(req.params.id) : null;
  if (!faq) res.status(404).json({ message: "FAQ not found" });
  return faq;
}

// GET /api/faqs - all FAQs in display order (About & FAQ page). Public.
router.get("/", async (req, res) => {
  const faqs = await Faq.find().sort({ order: 1, createdAt: 1 }).select(PUBLIC_FIELDS).lean();
  res.json(faqs);
});

// POST /api/faqs - add an FAQ (admin only).
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const faq = await Faq.create(pick(req.body, EDITABLE_FIELDS));
    res.status(201).json(faq);
  } catch (err) {
    sendError(res, err);
  }
});

// PUT /api/faqs/:id - edit the question, answer, or order (admin only).
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  const changes = pick(req.body, EDITABLE_FIELDS);
  if (!Object.keys(changes).length) {
    return res.status(400).json({ message: "Send the question, answer, or order to change" });
  }

  const faq = await findFaq(req, res);
  if (!faq) return;

  try {
    faq.set(changes);
    await faq.save();
    res.json(faq);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE /api/faqs/:id - remove an FAQ (admin only).
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const faq = await findFaq(req, res);
  if (!faq) return;

  await faq.deleteOne();
  res.status(204).end();
});

module.exports = router;
