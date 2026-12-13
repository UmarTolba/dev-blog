const mongoose = require("mongoose")

// The Express server and the Next.js pages run in one process, so they share this connection.
const connectDB = () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in .env.local (see .env.example).")
  }
  global.mongoConnection ??= mongoose.connect(process.env.MONGODB_URI).catch((error) => {
    global.mongoConnection = undefined
    throw error
  })
  return global.mongoConnection
}

module.exports = { connectDB }
