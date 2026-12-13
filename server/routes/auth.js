const express = require("express")
const {
  createSession,
  ensureInitialAdmin,
  getUserByEmail,
  normalizeEmail,
  registerUser,
  revokeSession,
  verifyPassword,
} = require("../auth")
const { clearSessionCookie, getSessionToken, setSessionCookie } = require("../middleware")

const router = express.Router()

// POST /api/auth/register
router.post("/register", async (req, res) => {
  await ensureInitialAdmin()
  const body = req.body
  if (
    !body ||
    typeof body.name !== "string" ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return res.status(400).json({ message: "Enter your name, email, and password." })
  }

  const name = body.name.trim()
  const email = normalizeEmail(body.email)
  const password = body.password
  if (
    !name ||
    name.length > 80 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 128
  ) {
    return res
      .status(400)
      .json({ message: "Use a name, valid email, and password of 8 to 128 characters." })
  }

  try {
    const user = await registerUser(name, email, password)
    setSessionCookie(res, await createSession(user.id))
    res.status(201).json({ user })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with that email already exists." })
    }
    throw error
  }
})

// POST /api/auth/login
router.post("/login", async (req, res) => {
  await ensureInitialAdmin()
  const body = req.body
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return res.status(400).json({ message: "Enter your email and password." })
  }

  const user = await getUserByEmail(body.email)
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    return res.status(401).json({ message: "Email or password is incorrect." })
  }

  setSessionCookie(res, await createSession(user.id))
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

// POST /api/auth/logout
router.post("/logout", async (req, res) => {
  await revokeSession(getSessionToken(req))
  clearSessionCookie(res)
  res.json({ message: "Signed out." })
})

module.exports = router
