import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PriceHistoryEntity,
  PriceHistorySchema,
} from '../database/schemas/price-history.schema';
import { ProductEntity, ProductSchema } from '../database/schemas/product.schema';
import {
  SubscriptionEntity,
  SubscriptionSchema,
} from '../database/schemas/subscription.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { DeepLinkService } from './deep-link.service';
import { PriceProviderService } from './price-provider.service';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';

@Module({
  imports: [
    HttpModule,
    NotificationsModule,
    MongooseModule.forFeature([
      { name: ProductEntity.name, schema: ProductSchema },
      { name: SubscriptionEntity.name, schema: SubscriptionSchema },
      { name: PriceHistoryEntity.name, schema: PriceHistorySchema },
    ]),
  ],
  controllers: [TrackingController],
  providers: [TrackingService, PriceProviderService, DeepLinkService],
  exports: [PriceProviderService, DeepLinkService],
})
export class TrackingModule {}
