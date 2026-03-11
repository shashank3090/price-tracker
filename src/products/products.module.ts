import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import {
  PriceHistoryEntity,
  PriceHistorySchema,
} from '../database/schemas/price-history.schema';
import { ProductEntity, ProductSchema } from '../database/schemas/product.schema';
import {
  SubscriptionEntity,
  SubscriptionSchema,
} from '../database/schemas/subscription.schema';
import { TrackingModule } from '../tracking/tracking.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [
    TrackingModule,
    MongooseModule.forFeature([
      { name: ProductEntity.name, schema: ProductSchema },
      { name: SubscriptionEntity.name, schema: SubscriptionSchema },
      { name: PriceHistoryEntity.name, schema: PriceHistorySchema },
    ]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
