const mongoose = require("mongoose");

const visitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    stadium: { type: mongoose.Schema.Types.ObjectId, ref: "Stadium", required: true },
    dateVisited: {
      type: Date,
      required: true,
      validate: {
        validator: (value) => value <= new Date(),
        message: "Visit date cannot be in the future",
      },
    },
    rating: {
      type: Number,
      required: true,
      min: [0.5, "Rating must be at least 0.5 stars"],
      max: [5, "Rating cannot be more than 5 stars"],
      // Half stars allowed: 0.5, 1, 1.5 ... 5
      validate: { validator: (value) => Number.isInteger(value * 2), message: "Rating must be in half-star steps (like 3.5)" },
    },
    note: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

// One visit per stadium per user
visitSchema.index({ user: 1, stadium: 1 }, { unique: true });

module.exports = mongoose.model("Visit", visitSchema);
