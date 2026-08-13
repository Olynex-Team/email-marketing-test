import * as fs from 'fs';
import * as path from 'path';

describe('Phase 8 Rate Limit Isolation', () => {
  it('Test D — Campaign queue has the campaign limiter', () => {
    const filePath = path.join(__dirname, 'campaign-email.worker.ts');
    const content = fs.readFileSync(filePath, 'utf8');
    
    expect(content).toContain('@Processor(CAMPAIGN_EMAIL_QUEUE_NAME');
    expect(content).toContain('limiter: {');
    expect(content).toContain('process.env.CAMPAIGN_PROVIDER_RATE_LIMIT');
  });

  it('Test E — EMAIL_QUEUE_NAME has no campaign limiter', () => {
    const filePath = path.join(__dirname, 'email.worker.ts');
    const content = fs.readFileSync(filePath, 'utf8');
    
    expect(content).toContain('@Processor(EMAIL_QUEUE_NAME)');
    expect(content).not.toContain('limiter:');
  });

  it('Test F — CampaignWorker enqueues to the campaign queue', () => {
    const filePath = path.join(__dirname, '../campaign/campaign.worker.ts');
    const content = fs.readFileSync(filePath, 'utf8');
    
    expect(content).toContain('@InjectQueue(CAMPAIGN_EMAIL_QUEUE_NAME)');
  });
});
