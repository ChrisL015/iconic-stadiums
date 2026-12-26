const mongoose = require("mongoose");

const factSchema = new mongoose.Schema(
  {
    stadium: { type: mongoose.Schema.Types.ObjectId, ref: "Stadium", required: true, index: true },
    type: { type: String, enum: ["history", "fun-fact"], default: "fun-fact" },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Fact", factSchema);
