const express = require("express");
const mongoose = require("mongoose");
const Visit = require("../models/Visit");
const Stadium = require("../models/Stadium");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const STADIUM_FIELDS = "name team city league image";
const EDITABLE_FIELDS = ["dateVisited", "rating", "note"];

const isId = (value) => mongoose.isValidObjectId(value);

// Express 5 leaves req.body undefined when no JSON body is sent.
function pick(body = {}, fields) {
  const out = {};
  for (const field of fields) {
    if (body[field] !== undefined) out[field] = body[field];
  }
  return out;
}

const FIELD_LABELS = { dateVisited: "visit date", rating: "rating", note: "note" };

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
    return res.status(409).json({ message: "You have already marked this stadium as visited" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Try again." });
}

// Loads a visit and makes sure it belongs to the logged-in user.
async function findOwnVisit(req, res) {
  if (!isId(req.params.id)) {
    res.status(404).json({ message: "Visit not found" });
    return null;
  }
  const visit = await Visit.findById(req.params.id);
  if (!visit) {
    res.status(404).json({ message: "Visit not found" });
    return null;
  }
  if (!visit.user.equals(req.user.id)) {
    res.status(403).json({ message: "You can only change your own visits" });
    return null;
  }
  return visit;
}

// GET /api/visits - the logged-in user's visits plus summary numbers.
router.get("/", async (req, res) => {
  const [visits, total] = await Promise.all([
    Visit.find({ user: req.user.id })
      .sort({ dateVisited: -1 })
      .populate("stadium", STADIUM_FIELDS),
    Stadium.countDocuments(),
  ]);

  // Skip visits whose stadium was deleted by an admin.
  const live = visits.filter((v) => v.stadium);
  const averageRating = live.length
    ? Math.round((live.reduce((sum, v) => sum + v.rating, 0) / live.length) * 10) / 10
    : null;

  res.json({ visits: live, summary: { visited: live.length, total, averageRating } });
});

// POST /api/visits - mark a stadium as visited.
router.post("/", async (req, res) => {
  const { stadium } = req.body ?? {};
  if (!isId(stadium) || !(await Stadium.exists({ _id: stadium }))) {
    return res.status(400).json({ message: "Choose a valid stadium" });
  }

  try {
    const visit = await Visit.create({
      ...pick(req.body, EDITABLE_FIELDS),
      stadium,
      user: req.user.id,
    });
    await visit.populate("stadium", STADIUM_FIELDS);
    res.status(201).json(visit);
  } catch (err) {
    sendError(res, err);
  }
});

// PUT /api/visits/:id - update the date, rating or note of your own visit.
router.put("/:id", async (req, res) => {
  const visit = await findOwnVisit(req, res);
  if (!visit) return;

  try {
    visit.set(pick(req.body, EDITABLE_FIELDS));
    await visit.save();
    await visit.populate("stadium", STADIUM_FIELDS);
    res.json(visit);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE /api/visits/:id - remove a stadium from your visited list.
router.delete("/:id", async (req, res) => {
  const visit = await findOwnVisit(req, res);
  if (!visit) return;

  await visit.deleteOne();
  res.status(204).end();
});

module.exports = router;
