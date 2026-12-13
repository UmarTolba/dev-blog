const { getUserFromToken, sessionCookie, sessionMaxAge } = require("./auth")

const getSessionToken = (req) => {
  const cookies = req.headers.cookie ? req.headers.cookie.split(";") : []
  for (const cookie of cookies) {
    const [name, ...value] = cookie.trim().split("=")
    if (name === sessionCookie) return decodeURIComponent(value.join("="))
  }
  return undefined
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
}

const setSessionCookie = (res, token) =>
  res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionMaxAge * 1000 })

const clearSessionCookie = (res) => res.clearCookie(sessionCookie, cookieOptions)

// Rejects the request with 401 unless a signed-in user sent it; sets req.user.
const requireUser = (message) => async (req, res, next) => {
  req.user = await getUserFromToken(getSessionToken(req))
  if (!req.user) return res.status(401).json({ message })
  next()
}

module.exports = { getSessionToken, setSessionCookie, clearSessionCookie, requireUser }
