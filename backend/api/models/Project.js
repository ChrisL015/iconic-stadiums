const mongoose = require("mongoose");

// One document holding the "About the Project" info and data sources for the About & FAQ page.
const sourceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 200 },
    url: {
      type: String,
      required: true,
      trim: true,
      match: [/^https?:\/\/\S+$/i, "Source URL must start with http:// or https://"],
    },
    usedFor: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    course: { type: String, required: true, trim: true, maxlength: 200 },
    summary: { type: String, required: true, trim: true, maxlength: 2000 },
    tools: [{ type: String, trim: true, maxlength: 50 }],
    sources: [sourceSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
