import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/**
 * Resolves the signed-in Clerk user to our Prisma User (create or link by email on first sign-in).
 * Uses upsert + retry so concurrent dashboard requests cannot hit duplicate `email` creates.
 *
 * Wrapped in `cache()` so layout + page (and nested server components) in the same request
 * share one Clerk lookup and one DB round-trip instead of repeating both.
 */
export const getOrCreateAppUser = cache(async function getOrCreateAppUser() {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (user) return user;

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress;
  if (!email) return null;

  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() || null;

  const existingByEmail = await prisma.user.findUnique({ where: { email } });

  try {
    return await prisma.user.upsert({
      where: { email },
      create: {
        email,
        name,
        clerkId: userId,
        emailVerifiedAt: new Date(),
      },
      update: {
        // Claim the row for the currently authenticated Clerk user. A stale
        // clerkId here usually means the Clerk instance was reset or the
        // account was re-created with the same email — Clerk already enforces
        // primary-email uniqueness, so trusting its userId is safe and avoids
        // a /login ↔ /dashboard redirect loop.
        clerkId: userId,
        ...(name ? { name } : {}),
        ...(existingByEmail && !existingByEmail.emailVerifiedAt
          ? { emailVerifiedAt: new Date() }
          : {}),
      },
    });
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    const byClerk = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (byClerk) return byClerk;
    const again = await prisma.user.findUnique({ where: { email } });
    if (again) {
      return prisma.user.update({
        where: { id: again.id },
        data: {
          clerkId: userId,
          ...(name ? { name } : {}),
          emailVerifiedAt: again.emailVerifiedAt ?? new Date(),
        },
      });
    }
    throw e;
  }
});
