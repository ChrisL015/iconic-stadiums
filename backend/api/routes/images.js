const router = require("express").Router();
const Image = require("../models/Image");

router.get("/:filename", async (req, res) => {
  try {
    const image = await Image.findOne({ filename: req.params.filename });
    if (!image) return res.status(404).json({ error: "Image not found" });
    res.type(image.contentType).send(image.data);
  } catch (err) {
    res.status(500).json({ error: "Could not load image" });
  }
});

module.exports = router;