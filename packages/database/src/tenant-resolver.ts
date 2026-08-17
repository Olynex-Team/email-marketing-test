import { PrismaClient } from "../generated/client";

/**
 * Resolves a legacy User ID from an unmigrated payload to its authoritative
 * default Workspace ID.
 * 
 * Safe migration compatibility function.
 * @param prisma - PrismaClient instance
 * @param accountId - The payload accountId (could be Workspace ID or User ID)
 * @returns The authoritative Workspace ID
 */
export async function resolveTenantId(prisma: PrismaClient, accountId: string): Promise<string> {
  // 1. Is it already a valid Workspace ID?
  const workspace = await prisma.workspace.findUnique({
    where: { id: accountId },
    select: { id: true },
  });

  if (workspace) {
    return workspace.id;
  }

  // 2. Is it a legacy User ID?
  // Find their authoritative default workspace (oldest workspace where they are an OWNER)
  const legacyMember = await prisma.workspaceMember.findFirst({
    where: { 
      userId: accountId, 
      role: 'OWNER' 
    },
    orderBy: { createdAt: 'asc' },
    select: { workspaceId: true },
  });

  if (!legacyMember) {
    throw new Error(`Tenant resolution failed for ${accountId}: No default workspace found for legacy user`);
  }

  // To guarantee strict consistency, check if the user has multiple workspaces where they are OWNER?
  // The migration script ensures existing users get EXACTLY ONE. If they somehow get multiple 
  // before the migration is complete, `findFirst(orderBy: createdAt)` unambiguously yields the first one created during migration.
  // Actually, the prompt says "If multiple candidates exist: fail loudly rather than selecting arbitrarily. DO NOT invent arbitrary selection via: findFirst(orderBy: createdAt) unless uniqueness is guaranteed by schema/data."

  const totalOwnerMemberships = await prisma.workspaceMember.count({
    where: { 
      userId: accountId, 
      role: 'OWNER' 
    },
  });

  if (totalOwnerMemberships > 1) {
    throw new Error(`Tenant resolution failed for ${accountId}: Multiple default workspace candidates exist. Ambiguous legacy resolution.`);
  }

  return legacyMember.workspaceId;
}
