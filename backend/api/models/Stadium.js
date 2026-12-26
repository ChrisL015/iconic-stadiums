const mongoose = require("mongoose");

const stadiumSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    team: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    league: { type: String, required: true, uppercase: true, enum: ["NFL", "MLB", "MLS"] },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: "Capacity must be a whole number" },
    },
    yearBuilt: {
      type: Number,
      required: true,
      min: 1800,
      max: new Date().getFullYear(),
      validate: { validator: Number.isInteger, message: "Year built must be a whole number" },
    },
    image: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    rank: { type: Number, min: 1 }, // midterm ranking; optional for new stadiums
  },
  { timestamps: true }
);

// No duplicate stadium names, ignoring upper/lower case
stadiumSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
// Speeds up league filtering and sorting
stadiumSchema.index({ league: 1, capacity: 1 });
stadiumSchema.index({ league: 1, yearBuilt: 1 });

module.exports = mongoose.model("Stadium", stadiumSchema, "stadiums");
