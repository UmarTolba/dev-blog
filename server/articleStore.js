const fs = require("node:fs/promises")
const path = require("node:path")
const moment = require("moment")
const { connectDB } = require("./db")
const Article = require("./models/Article")

const articlesDirectory = path.join(process.cwd(), "articles")

const slugify = (title) =>
  title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

const isArticleInput = (value) => {
  if (!value || typeof value !== "object") return false

  return (
    typeof value.title === "string" &&
    value.title.trim().length > 0 &&
    value.title.length <= 160 &&
    slugify(value.title).length > 0 &&
    typeof value.category === "string" &&
    value.category.trim().length > 0 &&
    value.category.length <= 60 &&
    typeof value.date === "string" &&
    moment(value.date, "DD-MM-YYYY", true).isValid() &&
    typeof value.content === "string" &&
    value.content.trim().length > 0 &&
    value.content.length <= 1_000_000
  )
}

const generateMd = ({ title, category, date, content }) =>
  `---\ntitle: ${JSON.stringify(title.trim())}\ncategory: ${JSON.stringify(category.trim())}\ndate: ${JSON.stringify(date)}\n---\n\n${content.trim()}\n`

const isMissingFile = (error) => error && error.code === "ENOENT"

// Article paths are stored with forward slashes, e.g. "articles/my-post.md".
const toRelativePath = (filePath) =>
  path.relative(process.cwd(), filePath).split(path.sep).join("/")

const getArticlePaths = async () => {
  await connectDB()
  const rows = await Article.find().sort({ path: 1 }).lean()
  return rows.map((row) => row.path)
}

const getArticlePath = async (slug) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null

  await connectDB()
  const row = await Article.findOne({ path: `articles/${slug}.md` }).lean()
  return row ? { path: row.path, userId: row.user ? String(row.user) : null } : null
}

const addArticlePath = async (filePath, userId) => {
  const relativePath = toRelativePath(filePath)
  if (!relativePath.startsWith("articles/")) {
    throw new Error("Article files must be stored in the articles directory.")
  }
  await connectDB()
  await Article.create({ path: relativePath, user: userId })
}

const removeArticlePath = async (filePath) => {
  await connectDB()
  await Article.deleteOne({ path: toRelativePath(filePath) })
}

// Keeps MongoDB in step with the .md files on disk (run once at server start).
const syncArticleFiles = async () => {
  await connectDB()
  await fs.mkdir(articlesDirectory, { recursive: true })
  const onDisk = (await fs.readdir(articlesDirectory))
    .filter((name) => name.endsWith(".md"))
    .map((name) => `articles/${name}`)

  await Article.deleteMany({ path: { $nin: onDisk } })
  for (const articlePath of onDisk) {
    await Article.updateOne(
      { path: articlePath },
      { $setOnInsert: { path: articlePath, user: null } },
      { upsert: true },
    )
  }
}

const createArticle = async (article, userId) => {
  const slug = slugify(article.title)
  if (!slug) throw new Error("The title must contain letters or numbers.")

  const filePath = path.join(articlesDirectory, `${slug}.md`)
  await fs.writeFile(filePath, generateMd(article), { flag: "wx" })
  try {
    await addArticlePath(filePath, userId)
  } catch (error) {
    await fs.unlink(filePath)
    throw error
  }
  return slug
}

const updateArticle = async (slug, article) => {
  const record = await getArticlePath(slug)
  if (!record) return false

  const filePath = path.join(process.cwd(), record.path)
  try {
    await fs.writeFile(filePath, generateMd(article), "utf-8")
  } catch (error) {
    if (isMissingFile(error)) {
      await removeArticlePath(filePath)
      return false
    }
    throw error
  }
  return true
}

const deleteArticle = async (slug) => {
  const record = await getArticlePath(slug)
  if (!record) return false

  const filePath = path.join(process.cwd(), record.path)
  try {
    await fs.unlink(filePath)
  } catch (error) {
    if (!isMissingFile(error)) throw error
    await removeArticlePath(filePath)
    return false
  }
  await removeArticlePath(filePath)
  return true
}

module.exports = {
  articlesDirectory,
  slugify,
  isArticleInput,
  getArticlePaths,
  getArticlePath,
  addArticlePath,
  removeArticlePath,
  syncArticleFiles,
  createArticle,
  updateArticle,
  deleteArticle,
}
