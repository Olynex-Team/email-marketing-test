import { prisma } from '@repo/database';

async function main() {
  const orphanedId = 'cmsr3vqzl0000d0twflfenk2u';
  const models = [
    'account', 'session', 'verification', 'user', 'workspace', 'workspaceMember', 'workspaceInvite',
    'apiKey', 'apiAuditLog', 'apiUsageLog', 'apiIdempotencyRecord', 'workflow', 'workflowExecution',
    'workflowExecutionStep', 'campaign', 'campaignContent', 'campaignRecipient', 'campaignEvent',
    'contact', 'importJob', 'exportJob', 'domainVerification', 'emailProvider', 'form', 'trackingToken',
    'landingPage', 'list', 'segment', 'senderIdentity', 'accountSettings', 'settingsAuditLog',
    'suppressionRecord', 'tag', 'template', 'trackingEvent', 'transactionalEmail', 'transactionalEmailUsage',
    'webhookEndpoint'
  ];

  console.log(`Searching for ID ${orphanedId} in all models...`);
  
  let foundInIds = [];
  let foundInAccountIds = [];
  let foundInUserIds = [];
  let foundInWorkspaceIds = [];

  for (const model of models) {
    try {
      const delegate = (prisma as any)[model];
      if (!delegate) continue;

      // Check if ID matches
      try {
        const idMatch = await delegate.findFirst({ where: { id: orphanedId } });
        if (idMatch) foundInIds.push(model);
      } catch (e) {}

      // Check if accountId matches
      try {
        const acctMatch = await delegate.findFirst({ where: { accountId: orphanedId } });
        if (acctMatch) foundInAccountIds.push(model);
      } catch (e) {}

      // Check if userId matches
      try {
        const userMatch = await delegate.findFirst({ where: { userId: orphanedId } });
        if (userMatch) foundInUserIds.push(model);
      } catch (e) {}

      // Check if workspaceId matches
      try {
        const wsMatch = await delegate.findFirst({ where: { workspaceId: orphanedId } });
        if (wsMatch) foundInWorkspaceIds.push(model);
      } catch (e) {}
    } catch (e) {}
  }

  console.log('Found as ID in:', foundInIds);
  console.log('Found as accountId in:', foundInAccountIds);
  console.log('Found as userId in:', foundInUserIds);
  console.log('Found as workspaceId in:', foundInWorkspaceIds);

  console.log('\nLet\'s check the specific workspace 803b...');
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: '803b6ccd-1bf1-4170-a379-84b2d6f35f84' },
    include: { workspace: true }
  });
  console.log('Memberships for user 803b:', memberships);

  const memberships2 = await prisma.workspaceMember.findMany({
    where: { userId: '1d49761f-01a0-4823-ae1c-cd62ef26e12a' },
    include: { workspace: true }
  });
  console.log('Memberships for user 1d49:', memberships2);

}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
