const mongoose = require("mongoose");

// The correct answer is the linked stadium's team, so it is not stored twice
const quizQuestionSchema = new mongoose.Schema(
  {
    stadium: { type: mongoose.Schema.Types.ObjectId, ref: "Stadium", required: true },
    hint: { type: String, required: true, trim: true, maxlength: 300 },
    difficulty: { type: String, required: true, enum: ["easy", "medium", "hard"], default: "medium" },
  },
  { timestamps: true }
);

// No repeated hint for the same stadium, ignoring upper/lower case.
// Also speeds up lookups by stadium.
quizQuestionSchema.index({ stadium: 1, hint: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

module.exports = mongoose.model("QuizQuestion", quizQuestionSchema);
