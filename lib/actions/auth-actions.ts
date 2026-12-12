"use server";

// Auth Actions for My Ninjaa Way
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { randomBytes } from "crypto";
import { sendPasswordResetEmail } from "@/lib/email";

const FALLBACK_MODULES = [
  {
    id: "fallback-calorie-calculator",
    slug: "calorie-calculator",
    title: "Calorie Calculator",
    description: "Estimate daily calorie & macro needs using BMR & TDEE scientific formulas.",
    icon: "Calculator",
    href: "/calorie-calculator",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accessStatus: "approved" as const,
  },
  {
    id: "fallback-nutrition",
    slug: "nutrition",
    title: "Nutrition Intelligence",
    description: "Track daily meals, calories, macros, vitamins, minerals, RDA gaps & daily habit focus.",
    icon: "Apple",
    href: "/nutrition",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accessStatus: "approved" as const,
  },
  {
    id: "fallback-clients",
    slug: "clients",
    title: "Client Management",
    description: "Manage client directory, services, billing, and access control.",
    icon: "Users",
    href: "/clients",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accessStatus: "unauthenticated" as const,
  },
  {
    id: "fallback-hockey-coach",
    slug: "hockey-coach",
    title: "Hockey Coaching",
    description: "Keep player records and plan field hockey strategies on an interactive board.",
    icon: "Swords",
    href: "/hockey-coach",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accessStatus: "unauthenticated" as const,
  },
];

export async function getFallbackModuleStatuses(session: any) {
  return FALLBACK_MODULES.map((module) => {
    if (session && session.user) {
      const role = (session.user as any).role;
      if (role === "admin") {
        return { ...module, accessStatus: "approved" as const };
      }
      if (module.slug === "calorie-calculator" || module.slug === "nutrition" || module.slug === "hockey-coach") {
        return { ...module, accessStatus: "approved" as const };
      }
      return { ...module, accessStatus: module.slug === "clients" ? "unauthenticated" as const : "not_requested" as const };
    }

    return { ...module, accessStatus: (module.slug === "calorie-calculator" || module.slug === "nutrition") ? "approved" : "unauthenticated" };
  });
}

export async function registerUser(formData: {
  name: string;
  email: string;
  password: string;
}) {
  try {
    const email = formData.email.trim().toLowerCase();
    const name = formData.name.trim();
    const password = formData.password;

    if (!email || !password || !name) {
      return { success: false, error: "All fields are required." };
    }

    if (password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, error: "An account with this email already exists." };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const isAdminEmail = email === process.env.ADMIN_EMAIL?.toLowerCase() || email === "sankalpyadav96@gmail.com";

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: isAdminEmail ? "admin" : "user",
      },
    });

    return { success: true, userId: user.id };
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, error: "Failed to register account." };
  }
}

export async function requestModuleAccess(moduleSlug: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: "You must be logged in to request access." };
    }

    const userId = (session.user as any).id;
    const targetModule = await prisma.module.findUnique({
      where: { slug: moduleSlug },
    });

    if (!targetModule) {
      return { success: false, error: "Module not found." };
    }

    // Client Management is admin-only: regular users cannot request access.
    if (targetModule.slug === "clients" && (session.user as any).role !== "admin") {
      return { success: false, error: "Client Management is available to admins only." };
    }

    const request = await prisma.accessRequest.upsert({
      where: {
        userId_moduleId: {
          userId,
          moduleId: targetModule.id,
        },
      },
      update: {
        status: "pending",
      },
      create: {
        userId,
        moduleId: targetModule.id,
        status: "pending",
      },
    });

    revalidatePath("/");
    revalidatePath("/clients");
    return { success: true, request };
  } catch (error) {
    console.error("Request access error:", error);
    return { success: false, error: "Failed to submit access request." };
  }
}

export async function updateAccessRequest(requestId: string, status: "approved" | "rejected") {
  try {
    const session = await auth();
    if (!session || !session.user || (session.user as any).role !== "admin") {
      return { success: false, error: "Unauthorized. Admin privileges required." };
    }

    const updated = await prisma.accessRequest.update({
      where: { id: requestId },
      data: { status },
      include: {
        user: true,
        module: true,
      },
    });

    revalidatePath("/");
    revalidatePath("/clients");
    return { success: true, request: updated };
  } catch (error) {
    console.error("Update access request error:", error);
    return { success: false, error: "Failed to update request status." };
  }
}

export async function getAccessRequests() {
  try {
    const session = await auth();
    if (!session || !session.user || (session.user as any).role !== "admin") {
      return [];
    }

    const requests = await prisma.accessRequest.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        module: {
          select: { id: true, title: true, slug: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return requests;
  } catch (error) {
    console.error("Error fetching access requests:", error);
    return [];
  }
}

export async function getUserModuleStatuses() {
  try {
    const session = await auth();
    const modules = await prisma.module.findMany({
      orderBy: { createdAt: "asc" },
    });

    if (!session || !session.user) {
      return modules
        .filter((m) => m.slug !== "clients" && m.title?.toLowerCase() !== "clients")
        .map((m) => ({
          ...m,
          accessStatus: (m.slug === "calorie-calculator" || m.slug === "nutrition") ? ("approved" as const) : ("unauthenticated" as const),
        }));
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;

    if (userRole === "admin") {
      return modules.map((m) => ({
        ...m,
        accessStatus: "approved" as const,
      }));
    }

    const userRequests = await prisma.accessRequest.findMany({
      where: { userId },
    });

    const requestMap = new Map(userRequests.map((r) => [r.moduleId, r.status]));

    // Client Management is admin-only: hide it from regular users.
    return modules
      .filter((m) => m.slug !== "clients" && m.title?.toLowerCase() !== "clients")
      .map((m) => {
        if (m.slug === "calorie-calculator" || m.slug === "nutrition" || m.slug === "hockey-coach") {
          return {
            ...m,
            accessStatus: "approved" as const,
          };
        }
        const status = requestMap.get(m.id);
        return {
          ...m,
          accessStatus: status
            ? (status as "pending" | "approved" | "rejected")
            : ("not_requested" as const),
        };
      });
  } catch (error) {
    const session = await auth().catch(() => null);
    console.error("Error getting module statuses:", error);
    return getFallbackModuleStatuses(session);
  }
}

export async function checkUserModuleAccess(moduleSlug: string) {
  try {
    if (moduleSlug === "calorie-calculator" || moduleSlug === "nutrition") {
      return { authorized: true, role: "public" };
    }

    const session = await auth();
    if (!session || !session.user) {
      return { authorized: false, reason: "unauthenticated" };
    }

    const role = (session.user as any).role;
    if (role === "admin") {
      return { authorized: true, role: "admin" };
    }

    if (moduleSlug === "hockey-coach") {
      return { authorized: true, role: "user" };
    }

    // Client Management is admin-only.
    if (moduleSlug === "clients") {
      return { authorized: false, reason: "restricted" };
    }

    const userId = (session.user as any).id;
    const targetModule = await prisma.module.findUnique({
      where: { slug: moduleSlug },
    });

    if (!targetModule) {
      return { authorized: false, reason: "not_found" };
    }

    const request = await prisma.accessRequest.findUnique({
      where: {
        userId_moduleId: {
          userId,
          moduleId: targetModule.id,
        },
      },
    });

    if (request?.status === "approved") {
      return { authorized: true, role: "user" };
    }

    return { authorized: false, reason: request?.status || "not_requested" };
  } catch (error) {
    console.error("Check user module access error:", error);
    return { authorized: false, reason: "error" };
  }
}

export async function changePassword(currentPassword: string, newPassword: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: "Unauthorized. Please sign in." };
    }

    if (!currentPassword || !newPassword) {
      return { success: false, error: "Both current and new passwords are required." };
    }

    if (newPassword.length < 6) {
      return { success: false, error: "New password must be at least 6 characters." };
    }

    const userId = (session.user as any).id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return { success: false, error: "User not found." };
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentValid) {
      return { success: false, error: "Current password is incorrect." };
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword },
    });

    return { success: true };
  } catch (error) {
    console.error("Change password error:", error);
    return { success: false, error: "Failed to change password." };
  }
}

export async function requestPasswordReset(emailInput: string) {
  try {
    const email = emailInput.trim().toLowerCase();

    if (!email) {
      return { success: false, error: "Email is required." };
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // To prevent email enumeration, return success even if user doesn't exist
    if (!user) {
      return {
        success: true,
        message: "If an account exists with that email, a password reset link has been sent.",
      };
    }

    // Rate limiting: check if a token was requested for this email in the last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentToken = await prisma.passwordResetToken.findFirst({
      where: {
        email,
        createdAt: {
          gte: fiveMinutesAgo,
        },
      },
    });

    if (recentToken) {
      return {
        success: false,
        error: "A password reset email was sent recently. Please check your inbox or wait 5 minutes before trying again.",
      };
    }

    // Dynamically resolve client origin from request headers
    let origin: string | undefined;
    try {
      const headersList = await headers();
      const host = headersList.get("x-forwarded-host") || headersList.get("host");
      const proto = headersList.get("x-forwarded-proto") || "https";
      if (host) {
        const protocol = host.includes("localhost") ? (proto || "http") : "https";
        origin = `${protocol}://${host}`;
      }
    } catch {
      // Headers may not be available in non-request contexts; getResolvedBaseUrl handles fallback
    }

    // Generate secure token & expiration (1 hour)
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Save token to DB
    const createdToken = await prisma.passwordResetToken.create({
      data: {
        email,
        token,
        expiresAt,
      },
    });

    // Send email via Resend with dynamic origin
    try {
      await sendPasswordResetEmail(email, token, origin);
    } catch (emailError) {
      // Rollback: delete token from DB if email sending fails
      // so the user is not locked out by the 5-minute rate limit on retry
      await prisma.passwordResetToken
        .delete({
          where: { id: createdToken.id },
        })
        .catch(() => {});
      throw emailError;
    }

    return {
      success: true,
      message: "If an account exists with that email, a password reset link has been sent.",
    };
  } catch (error: any) {
    console.error("Request password reset error:", error);
    return {
      success: false,
      error: error.message || "Failed to process password reset request. Please try again later.",
    };
  }
}

export async function resetPassword(tokenInput: string, newPassword: string) {
  try {
    const token = (tokenInput || "").trim();
    if (!token) {
      return { success: false, error: "Reset token is missing or invalid." };
    }

    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    // Find valid token
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken) {
      return { success: false, error: "Invalid or expired password reset link." };
    }

    if (resetToken.expiresAt < new Date()) {
      // Cleanup expired token
      await prisma.passwordResetToken.delete({ where: { token } }).catch(() => {});
      return { success: false, error: "This password reset link has expired. Please request a new one." };
    }

    const user = await prisma.user.findUnique({
      where: { email: resetToken.email },
    });

    if (!user) {
      return { success: false, error: "User associated with this token no longer exists." };
    }

    // Hash new password and update user
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { email: resetToken.email },
      data: { password: hashedPassword },
    });

    // Clean up all reset tokens for this email
    await prisma.passwordResetToken.deleteMany({
      where: { email: resetToken.email },
    });

    return { success: true, message: "Your password has been reset successfully." };
  } catch (error: any) {
    console.error("Reset password error:", error);
    return { success: false, error: "Failed to reset password. Please try again." };
  }
}

