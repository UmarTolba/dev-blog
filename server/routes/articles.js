const express = require("express")
const fs = require("node:fs/promises")
const path = require("node:path")
const matter = require("gray-matter")
const multer = require("multer")
const {
  addArticlePath,
  articlesDirectory,
  createArticle,
  deleteArticle,
  getArticlePath,
  isArticleInput,
  removeArticlePath,
  slugify,
  updateArticle,
} = require("../articleStore")
const { requireUser } = require("../middleware")

const router = express.Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })
const invalidArticle = { message: "Enter a title, category, valid date, and article text." }

// POST /api/articles — upload one or more Markdown files
router.post("/", requireUser("Sign in to upload articles."), upload.array("files"), async (req, res) => {
  const uploads = req.files || []
  if (uploads.length === 0) {
    return res.status(400).json({ message: "Choose at least one Markdown file to upload." })
  }

  const pendingArticles = []
  const slugs = new Set()
  for (const file of uploads) {
    if (!file.originalname.toLowerCase().endsWith(".md")) {
      return res.status(400).json({ message: `${file.originalname} is not a Markdown (.md) file.` })
    }

    const slug = slugify(path.basename(file.originalname, path.extname(file.originalname)))
    if (!slug || slugs.has(slug)) {
      return res
        .status(400)
        .json({ message: `The filename "${file.originalname}" is invalid or duplicated.` })
    }
    slugs.add(slug)

    const contents = file.buffer.toString("utf-8")
    const { data } = matter(contents)
    if (
      typeof data.title !== "string" ||
      !data.title.trim() ||
      typeof data.category !== "string" ||
      !data.category.trim() ||
      typeof data.date !== "string" ||
      !/^\d{2}-\d{2}-\d{4}$/.test(data.date)
    ) {
      return res.status(400).json({
        message: `${file.originalname} must include title, category, and a date in DD-MM-YYYY format in its front matter.`,
      })
    }
    pendingArticles.push({ filePath: path.join(articlesDirectory, `${slug}.md`), contents })
  }

  const createdPaths = []
  for (const article of pendingArticles) {
    try {
      await fs.writeFile(article.filePath, article.contents, { flag: "wx" })
      createdPaths.push(article.filePath)
      await addArticlePath(article.filePath, req.user.id)
    } catch (error) {
      // Undo the files written so far so a failed upload leaves nothing behind.
      for (const filePath of createdPaths) {
        await fs.unlink(filePath)
        await removeArticlePath(filePath)
      }
      if (error.code === "EEXIST" || error.code === 11000) {
        return res.status(409).json({ message: "An article with that filename already exists." })
      }
      throw error
    }
  }

  const count = pendingArticles.length
  res.json({ message: `${count} article${count === 1 ? "" : "s"} uploaded successfully.` })
})

// POST /api/articles/create — write a new article
router.post("/create", requireUser("Sign in to create articles."), async (req, res) => {
  if (!isArticleInput(req.body)) return res.status(400).json(invalidArticle)

  try {
    const slug = await createArticle(req.body, req.user.id)
    res.status(201).json({ slug, message: "Article created." })
  } catch (error) {
    if (error.code === "EEXIST" || error.code === 11000) {
      return res.status(409).json({ message: "An article with that title already exists." })
    }
    throw error
  }
})

// Loads the article and checks the signed-in user may change it.
const loadOwnArticle = (action) => async (req, res, next) => {
  const article = await getArticlePath(req.params.slug)
  if (!article) return res.status(404).json({ message: "Article not found." })
  if (req.user.role !== "admin" && article.userId !== req.user.id) {
    return res.status(403).json({ message: `You cannot ${action} this article.` })
  }
  next()
}

// PATCH /api/articles/:slug — edit an article
router.patch(
  "/:slug",
  requireUser("Sign in to edit articles."),
  loadOwnArticle("edit"),
  async (req, res) => {
    if (!isArticleInput(req.body)) return res.status(400).json(invalidArticle)
    if (!(await updateArticle(req.params.slug, req.body))) {
      return res.status(404).json({ message: "Article not found." })
    }
    res.json({ message: "Article updated." })
  },
)

// DELETE /api/articles/:slug — delete an article
router.delete(
  "/:slug",
  requireUser("Sign in to delete articles."),
  loadOwnArticle("delete"),
  async (req, res) => {
    if (!(await deleteArticle(req.params.slug))) {
      return res.status(404).json({ message: "Article not found." })
    }
    res.json({ message: "Article deleted." })
  },
)

module.exports = router
