const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("../config/db");

const Stadium = require("../api/models/Stadium");
const Faq = require("../api/models/Faq");
const Author = require("../api/models/Author");
const Fact = require("../api/models/Fact");
const Visit = require("../api/models/Visit");
const QuizQuestion = require("../api/models/QuizQuestion");
const User = require("../api/models/User");
const Image = require("../api/models/Image");
const Project = require("../api/models/Project");

const stadiumData = require("../data/stadiums.json");
const faqData = require("../data/faqs.json");
const authorData = require("../data/authors.json");
const quizData = require("../data/quizQuestions.json");
const projectData = require("../data/project.json");

// "assets/images/x.jpg" -> "/assets/images/x.jpg" so it works on nested React routes
const toPublicPath = (p) => "/" + p.replace(/^\/+/, "");

const stadiums = stadiumData.map(({ id, image, ...rest }) => ({
  ...rest,
  image: toPublicPath(image),
}));

const faqs = faqData.map(({ question, answer }, i) => ({ question, answer, order: i + 1 }));

const authors = authorData.map(({ id, photo, ...rest }, i) => ({
  ...rest,
  photo: toPublicPath(photo),
  order: i + 1,
}));

const content = [
  [Stadium, stadiums, "name"],
  [Faq, faqs, "question"],
  [Author, authors, "name"],
];

async function insertMissing(Model, docs, key) {
  let added = 0;
  for (const doc of docs) {
    if (await Model.exists({ [key]: doc[key] })) continue;
    await Model.create(doc); // create() runs schema validation
    added++;
  }
  console.log(`${Model.modelName}: ${added} added, ${docs.length - added} already present`);
}

// Each question names its stadium; the database needs that stadium's id
async function loadQuizQuestions() {
  let added = 0;
  for (const { stadium: name, hint, difficulty } of quizData) {
    const stadium = await Stadium.findOne({ name });
    if (!stadium) {
      console.warn(`QuizQuestion: skipped, no stadium named ${name}`);
      continue;
    }
    if (await QuizQuestion.exists({ stadium: stadium._id, hint })) continue;
    await QuizQuestion.create({ stadium: stadium._id, hint, difficulty });
    added++;
  }
  console.log(`QuizQuestion: ${added} added`);
}

// The About page's project info is a single document; add it only if it is missing
async function loadProject() {
  if (await Project.exists({})) {
    console.log("Project: already present");
    return;
  }
  await Project.create(projectData);
  console.log("Project: added");
}

const imageDir = path.join(__dirname, "..", "data", "images");
const contentTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function findImageFiles() {
  const files = fs.readdirSync(imageDir).filter((f) => contentTypes[path.extname(f).toLowerCase()]);
  const needed = [...stadiums.map((s) => s.image), ...authors.map((a) => a.photo)];
  const missing = needed.map((p) => path.posix.basename(p)).filter((f) => !files.includes(f));
  if (missing.length) throw new Error(`Missing from data/images: ${missing.join(", ")}`);
  return files;
}

async function loadImages(files) {
  for (const filename of files) {
    await Image.updateOne(
      { filename },
      {
        contentType: contentTypes[path.extname(filename).toLowerCase()],
        data: fs.readFileSync(path.join(imageDir, filename)),
      },
      { upsert: true, runValidators: true }
    );
  }
  console.log(`Image: ${files.length} saved`);
}

async function createAdmin() {
  const { ADMIN_NAME = "Admin", ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn("Admin: skipped, set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
    return;
  }
  if (ADMIN_PASSWORD.length < 8 || Buffer.byteLength(ADMIN_PASSWORD) > 72) {
    throw new Error("ADMIN_PASSWORD must be 8 to 72 characters");
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === "admin") console.log("Admin: already present");
    else console.warn(`Admin: ${email} belongs to a regular user, not changed`);
    return;
  }

  await User.create({
    name: ADMIN_NAME,
    email,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: "admin",
  });
  console.log(`Admin: created ${email}`);
}

async function seed() {
  // Validate everything first, so bad data never leaves the database half reset
  for (const [Model, docs] of content) {
    for (const doc of docs) await new Model(doc).validate();
  }
  await new Project(projectData).validate();

  const imageFiles = findImageFiles(); // fails here, before any database changes

  await connectDB();

  if (process.argv.includes("--reset")) {
    for (const Model of [Visit, Fact, QuizQuestion, Stadium, Faq, Author, Image, Project]) {
      await Model.deleteMany({});
    }
    console.log("Reset: content and visits cleared");
  }

  // Make sure unique indexes exist before inserting
  for (const Model of [Stadium, Faq, Author, Fact, Visit, QuizQuestion, User, Image]) {
    await Model.init();
  }

  for (const [Model, docs, key] of content) {
    await insertMissing(Model, docs, key);
  }
  await loadQuizQuestions(); // after stadiums, since questions link to them
  await loadProject();
  await loadImages(imageFiles);
  await createAdmin();
}

seed()
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
