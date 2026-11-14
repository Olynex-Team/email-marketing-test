import { z } from 'zod';

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export const acceptInviteSchema = z.object({
  token: z.string().trim().min(16, 'Invalid invite token'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']),
});

export type CreateWorkspaceDto = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberDto = z.infer<typeof inviteMemberSchema>;
export type AcceptInviteDto = z.infer<typeof acceptInviteSchema>;
export type UpdateMemberRoleDto = z.infer<typeof updateMemberRoleSchema>;
