import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Twilio from 'twilio';

@Injectable()
export class TwilioWhatsappProvider {
  private readonly logger = new Logger(TwilioWhatsappProvider.name);

  constructor(private readonly configService: ConfigService) {}

  async sendTextMessage(to: string, body: string): Promise<void> {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    const from = this.configService.get<string>('TWILIO_WHATSAPP_FROM');

    if (!accountSid || !authToken || !from) {
      this.logger.warn(
        'Twilio env vars missing. Message not sent. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM.',
      );
      return;
    }

    const client = Twilio(accountSid, authToken);
    await client.messages.create({
      from: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
      to: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
      body,
    });
  }
}
