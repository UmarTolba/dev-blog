const mongoose = require("mongoose")

// The article text lives in articles/<slug>.md; MongoDB keeps its path and its author.
const articleSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Article || mongoose.model("Article", articleSchema)
