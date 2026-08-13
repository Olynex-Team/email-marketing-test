import { prisma } from '@repo/database';

async function main() {
  console.log('Starting Workspace Migration Script (Phase 9B)');

  const users = await prisma.user.findMany();
  console.log(`Found ${users.length} users to migrate.`);

  // 21 Tenant-scoped models identified in Phase 9A
  const tenantModels = [
    "ApiKey",
    "ApiAuditLog",
    "ApiUsageLog",
    "ApiIdempotencyRecord",
    "Workflow",
    "WorkflowExecution",
    "WorkflowExecutionStep",
    "Campaign",
    "CampaignContent",
    "CampaignRecipient",
    "CampaignEvent",
    "Contact",
    "ImportJob",
    "ExportJob",
    "DomainVerification",
    "EmailProvider",
    "Form",
    "TrackingToken",
    "LandingPage",
    "List",
    "Segment",
    "SenderIdentity",
    "AccountSettings",
    "SettingsAuditLog",
    "SuppressionRecord",
    "Tag",
    "Template",
    "TrackingEvent",
    "TransactionalEmail",
    "TransactionalEmailUsage",
    "WebhookEndpoint"
  ];

  let migratedCount = 0;

  for (const user of users) {
    console.log(`Processing User ID: ${user.id} (${user.email})`);

    // 1. Check if user already has an OWNER workspace (Restart-safe idempotency)
    let membership = await prisma.workspaceMember.findFirst({
      where: {
        userId: user.id,
        role: 'OWNER',
      },
      include: {
        workspace: true,
      },
    });

    let workspace;

    if (membership) {
      workspace = membership.workspace;
      console.log(`User already has a default workspace: ${workspace.id}`);
    } else {
      // Create Default Workspace & Membership
      workspace = await prisma.workspace.create({
        data: {
          name: `${user.name}'s Workspace`,
          slug: `workspace-${user.id.substring(0, 8)}`,
          members: {
            create: {
              userId: user.id,
              role: 'OWNER',
            },
          },
        },
      });
      console.log(`Created new workspace: ${workspace.id}`);
    }

    // 2. Migrate records for all 21 tenant models
    let rowsUpdated = 0;
    
    // We run raw updates for performance and to bypass Prisma model abstractions if needed,
    // but Prisma's updateMany is perfectly safe here since all models share the accountId string field.
    for (const modelName of tenantModels) {
      const modelDelegate = (prisma as any)[modelName.charAt(0).toLowerCase() + modelName.slice(1)];
      
      if (!modelDelegate) {
        console.error(`Model delegate not found for ${modelName}`);
        continue;
      }

      try {
        const result = await modelDelegate.updateMany({
          where: {
            accountId: user.id,
          },
          data: {
            accountId: workspace.id,
          },
        });
        
        if (result.count > 0) {
          console.log(`Migrated ${result.count} records in ${modelName}`);
          rowsUpdated += result.count;
        }
      } catch (err: any) {
        console.error(`Failed to migrate ${modelName} for user ${user.id}: ${err.message}`);
        process.exit(1); // Fail loudly on migration anomaly
      }
    }
    
    console.log(`Finished migrating User ${user.id}. Total tenant rows updated: ${rowsUpdated}`);
    migratedCount++;
  }

  console.log(`Successfully migrated ${migratedCount} users.`);
}

main()
  .catch((e) => {
    console.error('Migration failed');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
