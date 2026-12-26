const express = require("express");
const mongoose = require("mongoose");
const Fact = require("../models/Fact");
const Stadium = require("../models/Stadium");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const EDITABLE_FIELDS = ["type", "text"];
const PUBLIC_FIELDS = "stadium type text createdAt";
const TYPES = Fact.schema.path("type").enumValues;

const isId = (value) => mongoose.isValidObjectId(value);

// Express 5 leaves req.body undefined when no JSON body is sent.
function pick(body = {}, fields) {
  const out = {};
  for (const field of fields) {
    if (body[field] !== undefined) out[field] = body[field];
  }
  return out;
}

const FIELD_LABELS = { type: "type", text: "fact" };

function validationMessage(err) {
  return Object.values(err.errors)
    .map((e) => (e.name === "CastError" ? `Enter a valid ${FIELD_LABELS[e.path] || e.path}` : e.message))
    .join(". ");
}

// Turns Mongoose errors into 400/409 responses; anything else is a real 500.
function sendError(res, err) {
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: validationMessage(err) });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "This stadium already has that fact" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Try again." });
}

async function findFact(req, res) {
  const fact = isId(req.params.id) ? await Fact.findById(req.params.id) : null;
  if (!fact) res.status(404).json({ message: "Fact not found" });
  return fact;
}

// GET /api/facts?stadium=<id>[&type=fun-fact|history]
// A stadium's fun facts and history for the Details page. Public: guests can read them.
router.get("/", async (req, res) => {
  const { stadium, type } = req.query;
  if (!isId(stadium)) {
    return res.status(400).json({ message: "Choose a valid stadium" });
  }
  if (type !== undefined && !TYPES.includes(type)) {
    return res.status(400).json({ message: "Type must be fun-fact or history" });
  }
  if (!(await Stadium.exists({ _id: stadium }))) {
    return res.status(404).json({ message: "Stadium not found" });
  }

  const filter = { stadium };
  if (type) filter.type = type;
  const facts = await Fact.find(filter)
    .sort({ type: 1, createdAt: 1 })
    .select(PUBLIC_FIELDS)
    .lean();
  res.json(facts);
});

// POST /api/facts - add a fact to a stadium (admin only).
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const { stadium } = req.body ?? {};
  if (!isId(stadium) || !(await Stadium.exists({ _id: stadium }))) {
    return res.status(400).json({ message: "Choose a valid stadium" });
  }

  try {
    const fact = await Fact.create({ ...pick(req.body, EDITABLE_FIELDS), stadium });
    res.status(201).json(fact);
  } catch (err) {
    sendError(res, err);
  }
});

// PUT /api/facts/:id - edit a fact's text or type (admin only).
// The stadium a fact belongs to can't be changed; delete it and add it again instead.
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  const changes = pick(req.body, EDITABLE_FIELDS);
  if (!Object.keys(changes).length) {
    return res.status(400).json({ message: "Send the text or type to change" });
  }

  const fact = await findFact(req, res);
  if (!fact) return;

  try {
    fact.set(changes);
    await fact.save();
    res.json(fact);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE /api/facts/:id - remove a fact (admin only).
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const fact = await findFact(req, res);
  if (!fact) return;

  await fact.deleteOne();
  res.status(204).end();
});

module.exports = router;
