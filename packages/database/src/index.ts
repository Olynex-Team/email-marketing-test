export { prisma } from "./prisma";
export * from "./auth";
export * from "../generated/client";

// Re-export better-auth utilities so API consumers use the tsup-bundled version
// instead of directly requiring ESM-only better-auth packages (which crashes on Vercel)
// @ts-ignore -- better-auth subpath types are resolved at build time by tsup
export { toNodeHandler, fromNodeHeaders } from "better-auth/node";
// @ts-ignore -- better-auth subpath types are resolved at build time by tsup
export { hashPassword } from "better-auth/crypto";
export * from "./tenant-resolver";  
 