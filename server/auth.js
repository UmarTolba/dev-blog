const { createHash, randomBytes, scryptSync, timingSafeEqual } = require("node:crypto")
const { connectDB } = require("./db")
const User = require("./models/User")
const Session = require("./models/Session")

const sessionCookie = "minimal_blog_session"
const sessionMaxAge = 60 * 60 * 24 * 7 // seconds

const hashPassword = (password) => {
  const salt = randomBytes(16).toString("hex")
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`
}

const verifyPassword = (password, storedHash) => {
  const [salt, hash] = storedHash.split(":")
  if (!salt || !hash || !/^[a-f0-9]{128}$/.test(hash)) return false

  const stored = Buffer.from(hash, "hex")
  const supplied = scryptSync(password, salt, 64)
  return timingSafeEqual(stored, supplied)
}

const normalizeEmail = (email) => email.trim().toLowerCase()

const toUser = (doc) => ({ id: String(doc._id), name: doc.name, email: doc.email, role: doc.role })

// Creates or updates the administrator from ADMIN_EMAIL / ADMIN_PASSWORD.
const ensureInitialAdmin = async () => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (!email && !password) return
  if (!email || !password || password.length < 12) {
    throw new Error("Set both ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.")
  }

  await connectDB()
  const normalizedEmail = normalizeEmail(email)
  const existing = await User.findOne({ email: normalizedEmail })
  if (!existing) {
    await User.create({
      name: "Administrator",
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: "admin",
    }).catch((error) => {
      if (error.code !== 11000) throw error
    })
    return
  }

  if (existing.role !== "admin" || !verifyPassword(password, existing.passwordHash)) {
    existing.role = "admin"
    existing.passwordHash = hashPassword(password)
    await existing.save()
  }
}

const registerUser = async (name, email, password) => {
  await connectDB()
  const user = await User.create({
    name: name.trim(),
    email: normalizeEmail(email),
    passwordHash: hashPassword(password),
  })
  return toUser(user)
}

const getUserByEmail = async (email) => {
  await connectDB()
  const user = await User.findOne({ email: normalizeEmail(email) })
  return user ? { ...toUser(user), passwordHash: user.passwordHash } : null
}

const countUsers = async () => {
  await connectDB()
  return User.countDocuments()
}

const hashToken = (token) => createHash("sha256").update(token).digest("hex")

const createSession = async (userId) => {
  await connectDB()
  const token = randomBytes(32).toString("base64url")
  await Session.create({
    tokenHash: hashToken(token),
    user: userId,
    expiresAt: new Date(Date.now() + sessionMaxAge * 1000),
  })
  return token
}

const revokeSession = async (token) => {
  if (!token) return
  await connectDB()
  await Session.deleteOne({ tokenHash: hashToken(token) })
}

const getUserFromToken = async (token) => {
  if (!token) return null

  await connectDB()
  const session = await Session.findOne({ tokenHash: hashToken(token) }).populate("user")
  if (!session || !session.user) return null
  if (session.expiresAt.getTime() <= Date.now()) {
    await revokeSession(token)
    return null
  }
  return toUser(session.user)
}

module.exports = {
  sessionCookie,
  sessionMaxAge,
  verifyPassword,
  normalizeEmail,
  ensureInitialAdmin,
  registerUser,
  getUserByEmail,
  countUsers,
  createSession,
  revokeSession,
  getUserFromToken,
}
