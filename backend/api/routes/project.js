const express = require("express");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const EDITABLE_FIELDS = ["course", "summary", "tools", "sources"];
const PUBLIC_FIELDS = "course summary tools sources";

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

// GET /api/project - the project description and data sources (About & FAQ page). Public.
router.get("/", async (req, res) => {
  const project = await Project.findOne().select(PUBLIC_FIELDS).lean();
  if (!project) {
    return res.status(404).json({ message: "Project info has not been added yet" });
  }
  res.json(project);
});

// PUT /api/project - edit the project info (admin only). Creates it if missing.
router.put("/", requireAuth, requireAdmin, async (req, res) => {
  const changes = pick(req.body, EDITABLE_FIELDS);
  if (!Object.keys(changes).length) {
    return res.status(400).json({ message: `Send at least one field to change: ${EDITABLE_FIELDS.join(", ")}` });
  }

  try {
    const project = (await Project.findOne()) ?? new Project();
    project.set(changes);
    await project.save();
    res.json(project);
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: validationMessage(err) });
    }
    console.error(err);
    res.status(500).json({ message: "Something went wrong. Try again." });
  }
});

module.exports = router;
