import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Interval } from '@nestjs/schedule';
import { AlertType } from '../common/enums/alert-type.enum';
import {
  PriceHistoryDocument,
  PriceHistoryEntity,
} from '../database/schemas/price-history.schema';
import { ProductDocument, ProductEntity } from '../database/schemas/product.schema';
import {
  SubscriptionDocument,
  SubscriptionEntity,
} from '../database/schemas/subscription.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { PriceProviderService } from './price-provider.service';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);
  private readonly cooldownMs = 12 * 60 * 60 * 1000;

  constructor(
    @InjectModel(ProductEntity.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(SubscriptionEntity.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
    @InjectModel(PriceHistoryEntity.name)
    private readonly priceHistoryModel: Model<PriceHistoryDocument>,
    private readonly priceProviderService: PriceProviderService, 
    private readonly notificationsService: NotificationsService,
  ) {}

  @Interval(60_000)
  async handleScheduledTracking(): Promise<void> {
    await this.runDueChecks();
  }

  async runDueChecks(): Promise<{ checked: number; notified: number }> {
    const now = new Date();
    const dueSubscriptions = await this.subscriptionModel.find({
      isActive: true,
      nextCheckAt: { $lte: now },
    });

    let notified = 0;

    for (const subscription of dueSubscriptions) {
      const product = await this.productModel.findById(subscription.productId);
      if (!product || !product.isActive) {
        continue;
      }

      try {
        const didNotify = await this.checkAndNotify(product, subscription);
        if (didNotify) {
          notified += 1;
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown tracking error';
        this.logger.error(`Failed tracking product ${String(product._id)}: ${message}`);
      } finally {
        subscription.nextCheckAt = new Date(now.getTime() + subscription.checkIntervalMinutes * 60_000);
        await subscription.save();
      }
    }

    return { checked: dueSubscriptions.length, notified };
  }

  private async checkAndNotify(
    product: ProductDocument,
    subscription: SubscriptionDocument,
  ): Promise<boolean> {
    const latestBeforeCheck = await this.getLatestHistory(String(product._id));
    const snapshot = await this.priceProviderService.fetchProductSnapshot({
      platform: product.platform,
      productUrl: product.url,
      externalId: product.externalId,
    });

    product.title = snapshot.title;
    product.imageUrl = snapshot.imageUrl;
    await product.save();

    const latestNow = await this.priceHistoryModel.create({
      productId: product._id,
      price: snapshot.price,
      currency: snapshot.currency,
      available: snapshot.available,
      checkedAt: new Date(),
      source: 'option_a_api',
    });

    const shouldNotify = this.shouldNotify(subscription, latestBeforeCheck, latestNow);
    if (!shouldNotify) {
      return false;
    }

    await this.notificationsService.sendPriceAlert(
      subscription,
      product,
      latestNow,
      subscription.targetPrice,
    );
    subscription.lastNotifiedPrice = latestNow.price;
    subscription.lastNotifiedAt = new Date();
    await subscription.save();
    return true;
  }

  private shouldNotify(
    subscription: SubscriptionDocument,
    previous: PriceHistoryDocument | null,
    current: PriceHistoryDocument,
  ): boolean {
    const inCooldown =
      subscription.lastNotifiedAt &&
      Date.now() - subscription.lastNotifiedAt.getTime() < this.cooldownMs;

    if (inCooldown) {
      return false;
    }

    const belowTarget =
      subscription.targetPrice !== undefined && current.price <= subscription.targetPrice;
    const priceDrop = previous ? current.price < previous.price : false;

    switch (subscription.alertType) {
      case AlertType.BELOW_TARGET:
        return belowTarget;
      case AlertType.PRICE_DROP:
        return priceDrop;
      case AlertType.BOTH:
        return belowTarget || priceDrop;
      default:
        return false;
    }
  }

  private getLatestHistory(productId: string): Promise<PriceHistoryDocument | null> {
    return this.priceHistoryModel.findOne({ productId }).sort({ checkedAt: -1 });
  }
}
