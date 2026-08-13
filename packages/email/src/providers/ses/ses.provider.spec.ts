import { AwsSesProvider } from './ses.provider';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

jest.mock('@aws-sdk/client-sesv2', () => {
  return {
    SESv2Client: jest.fn().mockImplementation(() => ({
      send: jest.fn().mockResolvedValue({ MessageId: 'msg_test' })
    })),
    SendEmailCommand: jest.fn()
  };
});

describe('AwsSesProvider', () => {
  let provider: AwsSesProvider;
  let clientMock: jest.Mocked<SESv2Client>;

  beforeEach(() => {
    provider = new AwsSesProvider({
      region: 'us-east-1',
      accessKeyId: 'test',
      secretAccessKey: 'test'
    });
    
    // SESv2Client is mocked as a constructor
    clientMock = (provider as any).client;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should map standard fields correctly to SendEmailCommand', async () => {
    await provider.sendEmail({
      to: 'recipient@example.com',
      from: 'sender@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
      replyTo: 'reply@example.com'
    });

    expect(SendEmailCommand).toHaveBeenCalled();
    const commandPayload = (SendEmailCommand as unknown as jest.Mock).mock.calls[0][0];
    
    expect(commandPayload.FromEmailAddress).toBe('sender@example.com');
    expect(commandPayload.Destination.ToAddresses).toEqual(['recipient@example.com']);
    expect(commandPayload.ReplyToAddresses).toEqual(['reply@example.com']);
    expect(commandPayload.Content.Simple.Subject.Data).toBe('Test Subject');
    expect(commandPayload.Content.Simple.Body.Html.Data).toBe('<p>Test HTML</p>');
    expect(commandPayload.Content.Simple.Headers).toBeUndefined();
  });

  it('should preserve custom headers like List-Unsubscribe', async () => {
    await provider.sendEmail({
      to: 'recipient@example.com',
      from: 'sender@example.com',
      subject: 'Campaign Email',
      html: '<p>Content</p>',
      headers: {
        'List-Unsubscribe': '<https://example.com/unsub>',
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
      }
    });

    expect(SendEmailCommand).toHaveBeenCalled();
    const commandPayload = (SendEmailCommand as unknown as jest.Mock).mock.calls[0][0];

    expect(commandPayload.Content.Simple.Headers).toBeDefined();
    expect(commandPayload.Content.Simple.Headers).toEqual(
      expect.arrayContaining([
        { Name: 'List-Unsubscribe', Value: '<https://example.com/unsub>' },
        { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }
      ])
    );
  });
});
