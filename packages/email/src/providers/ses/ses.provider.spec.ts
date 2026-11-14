import { AwsSesProvider } from './ses.provider';
import {
  SESv2Client,
  SendEmailCommand,
  PutEmailIdentityMailFromAttributesCommand,
  GetEmailIdentityCommand,
} from '@aws-sdk/client-sesv2';

jest.mock('@aws-sdk/client-sesv2', () => {
  return {
    SESv2Client: jest.fn().mockImplementation(() => ({
      send: jest.fn().mockResolvedValue({ MessageId: 'msg_test' })
    })),
    SendEmailCommand: jest.fn(),
    PutEmailIdentityMailFromAttributesCommand: jest.fn(),
    GetEmailIdentityCommand: jest.fn(),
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

  it('should automatically include plain-text MIME part from HTML when text is omitted', async () => {
    await provider.sendEmail({
      to: 'recipient@example.com',
      from: 'sender@example.com',
      subject: 'Multipart Test',
      html: '<h1>Hello World</h1><p>Visit <a href="https://olynex.space">Olynex</a></p>',
    });

    const commandPayload = (SendEmailCommand as unknown as jest.Mock).mock.calls[0][0];
    expect(commandPayload.Content.Simple.Body.Text.Data).toContain('Hello World');
    expect(commandPayload.Content.Simple.Body.Text.Data).toContain('Olynex (https://olynex.space)');
  });

  it('should configure Custom MAIL FROM attributes and return MX/SPF records', async () => {
    (clientMock.send as jest.Mock)
      .mockResolvedValueOnce({}) // PutEmailIdentityMailFromAttributesCommand
      .mockResolvedValueOnce({
        DkimAttributes: { Tokens: ['tok1'] },
        MailFromAttributes: { MailFromDomain: 'mail.example.com' },
      });

    const res = await provider.configureMailFrom('example.com', 'mail');
    expect(PutEmailIdentityMailFromAttributesCommand).toHaveBeenCalledWith({
      EmailIdentity: 'example.com',
      MailFromDomain: 'mail.example.com',
      BehaviorOnMxFailure: 'USE_DEFAULT_VALUE',
    });
    expect(GetEmailIdentityCommand).toHaveBeenCalledWith({
      EmailIdentity: 'example.com',
    });
    expect(res.success).toBe(true);
    expect(res.mailFromDomain).toBe('mail.example.com');
    expect(res.records).toHaveLength(2);
    expect(res.records?.[0]?.type).toBe('MX');
  });

  it('should treat sender identity as VERIFIED when parent domain is verified for sending', async () => {
    (clientMock.send as jest.Mock).mockResolvedValueOnce({
      VerifiedForSendingStatus: true,
      VerificationStatus: 'SUCCESS',
    });

    const res = await provider.verifySenderIdentity('hello@mockuphive.com');
    expect(GetEmailIdentityCommand).toHaveBeenCalledWith({
      EmailIdentity: 'mockuphive.com',
    });
    expect(res.success).toBe(true);
    expect(res.status).toBe('VERIFIED');
  });

  it('should normalize a full FQDN passed as mailFromSubdomain without doubling the domain', async () => {
    (clientMock.send as jest.Mock)
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({
        DkimAttributes: { Tokens: ['tok1'] },
        MailFromAttributes: { MailFromDomain: 'bounce.mail.mockuphive.com' },
      });

    const res = await provider.configureMailFrom(
      'mail.mockuphive.com',
      'bounce.mail.mockuphive.com',
    );
    expect(PutEmailIdentityMailFromAttributesCommand).toHaveBeenCalledWith({
      EmailIdentity: 'mail.mockuphive.com',
      MailFromDomain: 'bounce.mail.mockuphive.com',
      BehaviorOnMxFailure: 'USE_DEFAULT_VALUE',
    });
    expect(res.success).toBe(true);
    expect(res.mailFromDomain).toBe('bounce.mail.mockuphive.com');
  });
});
