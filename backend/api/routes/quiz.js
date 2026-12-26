const express = require("express");
const QuizQuestion = require("../models/QuizQuestion");
const Stadium = require("../models/Stadium");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const FIELDS = ["stadium", "hint", "difficulty"];
const STADIUM_FIELDS = "name team city league";
const pickFields = (body = {}) =>
  Object.fromEntries(FIELDS.filter((f) => Object.hasOwn(body, f)).map((f) => [f, body[f]]));

// Validates and saves a new or edited question, then sends the response
async function saveQuestion(question, res, status) {
  try {
    await question.validate();
    const stadium = await Stadium.findById(question.stadium);
    if (!stadium) {
      return res.status(404).json({ message: "Stadium not found" });
    }
    await question.save();
    await question.populate("stadium", STADIUM_FIELDS);
    res.status(status).json(question);
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.fromEntries(
        Object.values(err.errors).map((e) => [e.path, e.name === "CastError" ? `Invalid ${e.path}` : e.message])
      );
      return res.status(400).json({ message: "Validation failed", errors });
    }
    if (err.code === 11000) {
      return res.status(409).json({ message: "This stadium already has a question with that hint" });
    }
    throw err;
  }
}

// Returns a new array in random order
const shuffle = (items) =>
  items
    .map((item) => ({ item, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

// GET /api/quiz/questions?count=10 (public). The team and city are not sent
router.get("/questions", async (req, res) => {
  const count = Number(req.query.count ?? 10);
  if (!Number.isInteger(count) || count < 1 || count > 20) {
    return res.status(400).json({ message: "Count must be a whole number from 1 to 20" });
  }
  const [saved, teams] = await Promise.all([QuizQuestion.find().populate("stadium"), Stadium.distinct("team")]);
  const usable = saved.filter((q) => q.stadium); // skips questions whose stadium is gone
  const questions = shuffle(usable)
    .slice(0, count)
    .map(({ _id, stadium, hint, difficulty }) => {
      const wrong = shuffle(teams.filter((t) => t !== stadium.team)).slice(0, 3);
      return {
        quizQuestionId: _id,
        image: stadium.image,
        capacity: stadium.capacity,
        yearBuilt: stadium.yearBuilt,
        hint,
        difficulty,
        options: shuffle([stadium.team, ...wrong]),
      };
    });
  res.json({ questions, total: questions.length });
});

// POST /api/quiz/answer (public)  { quizQuestionId, answer }
router.post("/answer", async (req, res) => {
  const { quizQuestionId, answer } = req.body || {};
  if (!OBJECT_ID_REGEX.test(quizQuestionId) || typeof answer !== "string") {
    return res.status(400).json({ message: "A valid quizQuestionId and answer are required" });
  }
  const question = await QuizQuestion.findById(quizQuestionId).populate("stadium");
  if (!question?.stadium) {
    return res.status(404).json({ message: "Question not found" });
  }
  const correctTeam = question.stadium.team;
  res.json({ correct: answer === correctTeam, correctTeam });
});

// GET /api/quiz/questions/all (admin)
router.get("/questions/all", requireAuth, requireAdmin, async (req, res) => {
  const questions = await QuizQuestion.find().sort({ createdAt: -1, _id: 1 }).populate("stadium", STADIUM_FIELDS);
  res.json({ questions, total: questions.length });
});

// POST /api/quiz/questions (admin)
router.post("/questions", requireAuth, requireAdmin, async (req, res) => {
  await saveQuestion(new QuizQuestion(pickFields(req.body)), res, 201);
});

// PUT /api/quiz/questions/:id (admin). Only the fields sent are changed
router.put("/questions/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid question id" });
  }
  const updates = pickFields(req.body);
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No question fields to update" });
  }
  const question = await QuizQuestion.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }
  question.set(updates);
  await saveQuestion(question, res, 200);
});

// DELETE /api/quiz/questions/:id (admin)
router.delete("/questions/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid question id" });
  }
  const question = await QuizQuestion.findByIdAndDelete(req.params.id);
  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }
  res.json({ message: "Question deleted", id: question._id });
});

module.exports = router;
