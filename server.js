// Express server: serves the REST API under /api and hands every other request to the React (Next.js) front end.
// "npm start" passes --production (works on Windows, macOS and Linux).
const dev = !process.argv.includes("--production")
if (!dev) process.env.NODE_ENV = "production"
require("@next/env").loadEnvConfig(process.cwd(), dev)

const express = require("express")
const multer = require("multer")
const next = require("next")
const { connectDB } = require("./server/db")
const { syncArticleFiles } = require("./server/articleStore")
const authRoutes = require("./server/routes/auth")
const articleRoutes = require("./server/routes/articles")

const port = Number(process.env.PORT) || 3000
const nextApp = next({ dev })
const handle = nextApp.getRequestHandler()

const start = async () => {
  await connectDB()
  await syncArticleFiles()
  console.log("Connected to MongoDB")
  await nextApp.prepare()

  const app = express()
  app.use("/api", express.json({ limit: "2mb" }))
  app.use("/api/auth", authRoutes)
  app.use("/api/articles", articleRoutes)
  app.use("/api", (req, res) => res.status(404).json({ message: "Not found." }))

  // Errors thrown in API routes end up here.
  app.use("/api", (error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ message: "The request body is not valid JSON." })
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ message: "Each file must be smaller than 5 MB." })
    }
    console.error(error)
    res.status(500).json({ message: "Something went wrong on the server." })
  })

  app.use((req, res) => handle(req, res))

  app.listen(port, () => console.log(`Dev Blog running on http://localhost:${port}`))
}

start().catch((error) => {
  console.error("Server failed to start:", error.message)
  process.exit(1)
})
