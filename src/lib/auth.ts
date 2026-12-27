import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkRateLimit, resetRateLimitKey } from "@/lib/rate-limit";

const CredentialsSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = CredentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const rateKey = `auth:login:${parsed.data.email}`;
        if (!checkRateLimit(rateKey, 10, 15 * 60_000).allowed) {
          return null;
        }

        let user: {
          id: string;
          name: string;
          email: string;
          handle: string;
          passwordHash: string;
        } | null;

        try {
          user = await db.user.findUnique({
            where: { email: parsed.data.email },
            select: {
              id: true,
              name: true,
              email: true,
              handle: true,
              passwordHash: true,
            },
          });
        } catch {
          resetRateLimitKey(rateKey);
          throw new Error("DATABASE_UNAVAILABLE");
        }

        if (!user) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;

        resetRateLimitKey(rateKey);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          handle: user.handle,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.sub = user.id;
        if ("handle" in user && typeof user.handle === "string") {
          token.handle = user.handle;
        }
      }
      return token;
    },
    async session({ session, token }) {
      const userId = token.id ?? token.sub;
      if (session.user && userId) {
        session.user.id = userId;
        if (typeof token.handle === "string") {
          session.user.handle = token.handle;
        }
      }
      return session;
    },
  },
};

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  handle: string;
}

export const getRequiredUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || !session.user.email) return null;
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name ?? "",
      handle: session.user.handle ?? "",
    };
  }
);
