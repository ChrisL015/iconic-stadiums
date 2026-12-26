const mongoose = require("mongoose");

const authorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    major: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true },
    bio: { type: String, required: true, trim: true },
    photo: { type: String, required: true, trim: true },
    contribution: { type: String, required: true, trim: true },
    pages: [{ type: String, trim: true }],
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Author", authorSchema);
