import "server-only"

import { cookies } from "next/headers"
import { getUserFromToken, sessionCookie } from "@/server/auth"

export type UserRole = "admin" | "user"

export type User = {
  id: string
  name: string
  email: string
  role: UserRole
}

// Server components read the signed-in user from the same MongoDB sessions the Express API creates.
export const getCurrentUser = async (): Promise<User | null> =>
  getUserFromToken(cookies().get(sessionCookie)?.value)
