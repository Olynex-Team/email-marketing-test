import { prisma } from '@repo/database';

async function main() {
  console.log('--- TARGETED ORPHAN REPAIR SCRIPT ---');
  
  const orphanId = 'cmsr3vqzl0000d0twflfenk2u';
  const expectedOriginalUserId = '803b6ccd-1bf1-4170-a379-84b2d6f35f84';
  const targetWorkspaceId = 'cmsr4p5jc0000nctw56zaphzw';

  console.log('Verifying ownership relationship...');
  
  const ownership = await prisma.workspaceMember.findFirst({
    where: {
      userId: expectedOriginalUserId,
      workspaceId: targetWorkspaceId,
      role: 'OWNER'
    }
  });

  if (!ownership) {
    console.error(`FATAL: User ${expectedOriginalUserId} is NOT the OWNER of Workspace ${targetWorkspaceId}. Aborting.`);
    process.exit(1);
  }
  
  console.log('✅ Ownership verified. User is the owner of the target workspace.');

  const tenantModels = [
    'ApiKey', 'ApiAuditLog', 'ApiUsageLog', 'ApiIdempotencyRecord',
    'Workflow', 'WorkflowExecution', 'WorkflowExecutionStep',
    'Campaign', 'CampaignContent', 'CampaignRecipient', 'CampaignEvent',
    'Contact', 'ImportJob', 'ExportJob', 'DomainVerification',
    'EmailProvider', 'Form', 'TrackingToken', 'LandingPage',
    'List', 'Segment', 'SenderIdentity', 'AccountSettings',
    'SettingsAuditLog', 'SuppressionRecord', 'Tag', 'Template',
    'TrackingEvent', 'TransactionalEmail', 'TransactionalEmailUsage',
    'WebhookEndpoint'
  ];

  console.log(`\nBeginning targeted repair in an interactive transaction...`);

  await prisma.$transaction(async (tx) => {
    let totalUpdated = 0;

    for (const modelName of tenantModels) {
      const delegate = (tx as any)[modelName.charAt(0).toLowerCase() + modelName.slice(1)];
      if (!delegate) continue;

      let beforeCount = 0;
      try {
        beforeCount = await delegate.count({ where: { accountId: orphanId } });
      } catch (e) {
        continue;
      }

      let updatedCount = 0;
      if (beforeCount > 0) {
        const orphanedRecords = await delegate.findMany({ where: { accountId: orphanId } });
        
        for (const rec of orphanedRecords) {
          let conflict = false;
          if (modelName === 'Contact' && rec.email) {
            const existing = await delegate.findFirst({ where: { accountId: targetWorkspaceId, email: rec.email } });
            if (existing) conflict = true;
          } else if ((modelName === 'List' || modelName === 'Segment' || modelName === 'Tag' || modelName === 'Template') && rec.name) {
             const existing = await delegate.findFirst({ where: { accountId: targetWorkspaceId, name: rec.name } });
             if (existing) conflict = true;
          } else if (modelName === 'SenderIdentity' && rec.email) {
             const existing = await delegate.findFirst({ where: { accountId: targetWorkspaceId, email: rec.email } });
             if (existing) conflict = true;
          } else if (modelName === 'DomainVerification' && rec.domain) {
             const existing = await delegate.findFirst({ where: { accountId: targetWorkspaceId, domain: rec.domain } });
             if (existing) conflict = true;
          } else if (modelName === 'AccountSettings') {
             const existing = await delegate.findFirst({ where: { accountId: targetWorkspaceId } });
             if (existing) conflict = true;
          }

          if (conflict) {
            await delegate.delete({ where: { id: rec.id } });
          } else {
            // We are confident it won't throw P2002 now
            await delegate.update({
              where: { id: rec.id },
              data: { accountId: targetWorkspaceId }
            });
            updatedCount++;
          }
        }
      }

      const afterCount = await delegate.count({ where: { accountId: orphanId } });
      totalUpdated += updatedCount;
      
      if (beforeCount > 0) {
        console.log(`- ${modelName}: found ${beforeCount}, updated ${updatedCount}, remaining ${afterCount}`);
      }
    }

    console.log(`\nTransaction complete. Total records repaired: ${totalUpdated}`);
  }, {
    timeout: 30000 
  });

  console.log('\n--- REPAIR COMPLETE ---');
}

main()
  .catch((e) => {
    console.error('Script failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
