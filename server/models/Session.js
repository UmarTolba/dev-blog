const mongoose = require("mongoose")

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  // MongoDB deletes the session automatically once this date passes.
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
})

module.exports = mongoose.models.Session || mongoose.model("Session", sessionSchema)
