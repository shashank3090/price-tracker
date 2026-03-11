import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { TwilioWhatsappProvider } from './twilio-whatsapp.provider';

@Module({
  providers: [NotificationsService, TwilioWhatsappProvider],
  exports: [NotificationsService],
})
export class NotificationsModule {}
