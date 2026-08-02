import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { ENV } from "./config";
import { prisma } from "./prisma";

export const auth = betterAuth({
  baseURL: ENV.better_auth_url!,
  trustedOrigins: [ENV.client_url!],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: ENV.better_auth_secret!,
  advanced: { cookiePrefix: "email_marketing" },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "ADMIN" },
      banned: { type: "boolean", defaultValue: false },
    },
  },
});
