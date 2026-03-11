import { Injectable } from '@nestjs/common';
import { TwilioWhatsappProvider } from './twilio-whatsapp.provider';

interface AlertSubscriptionInput {
  whatsappNumber: string;
}

interface AlertProductInput {
  title: string;
  platform: string;
  appDeepLink?: string;
  url: string;
}

interface AlertPriceInput {
  price: number;
  checkedAt: Date;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly twilioProvider: TwilioWhatsappProvider) {}

  async sendPriceAlert(
    subscription: AlertSubscriptionInput,
    product: AlertProductInput,
    latest: AlertPriceInput,
    targetPrice?: number,
  ): Promise<void> {
    const lines = [
      'Price Alert!',
      `Product: ${product.title}`,
      `Current Price: Rs ${latest.price.toLocaleString('en-IN')}`,
      targetPrice ? `Target Price: Rs ${targetPrice.toLocaleString('en-IN')}` : undefined,
      `Store: ${product.platform}`,
      product.appDeepLink ? `Open in app: ${product.appDeepLink}` : undefined,
      `Fallback web link: ${product.url}`,
      `Checked at: ${latest.checkedAt.toISOString()}`,
    ].filter(Boolean);

    await this.twilioProvider.sendTextMessage(subscription.whatsappNumber, lines.join('\n'));
  }
}
