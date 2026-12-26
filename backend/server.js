require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/assets/images", require("./api/routes/images"));
app.use("/api/auth", require("./api/routes/auth"));
app.use("/api/visits", require("./api/routes/visits"));
app.use("/api/stadiums", require("./api/routes/stadium"));
app.use("/api/quiz", require("./api/routes/quiz"));
app.use("/api/facts", require("./api/routes/facts"));
app.use("/api/faqs", require("./api/routes/faqs"));
app.use("/api/authors", require("./api/routes/authors"));
app.use("/api/project", require("./api/routes/project"));

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Unknown API routes get a JSON 404 (the frontend shows the message) instead of Express's HTML page.
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ message: status < 500 ? "Invalid request" : "Internal server error" });
});

const port = process.env.PORT || 8080;

connectDB()
  .then(() => {
    app.listen(port, () => console.log(`API listening at http://localhost:${port}`));
  })
  .catch((err) => {
    console.error("Could not connect to MongoDB:", err.message);
    process.exit(1);
  });