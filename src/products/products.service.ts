import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AlertType } from '../common/enums/alert-type.enum';
import { Platform } from '../common/enums/platform.enum';
import {
  PriceHistoryDocument,
  PriceHistoryEntity,
} from '../database/schemas/price-history.schema';
import { ProductDocument, ProductEntity } from '../database/schemas/product.schema';
import {
  SubscriptionDocument,
  SubscriptionEntity,
} from '../database/schemas/subscription.schema';
import { DeepLinkService } from '../tracking/deep-link.service';
import { PriceProviderService } from '../tracking/price-provider.service';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(ProductEntity.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(SubscriptionEntity.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
    @InjectModel(PriceHistoryEntity.name)
    private readonly priceHistoryModel: Model<PriceHistoryDocument>,
    private readonly priceProviderService: PriceProviderService,
    private readonly deepLinkService: DeepLinkService,
  ) {}

  async createProductAndSubscription(dto: CreateProductDto): Promise<{
    product: ProductDocument;
    subscription: SubscriptionDocument;
    latestPrice: PriceHistoryDocument;
  }> {
    const platform = this.detectPlatform(dto.productUrl);
    const externalId = this.extractExternalId(dto.productUrl, platform);
    const now = new Date();

    let product = await this.productModel.findOne({ platform, externalId });

    if (!product) {
      const snapshot = await this.priceProviderService.fetchProductSnapshot({
        platform,
        productUrl: dto.productUrl,
        externalId,
      });

      const links = this.deepLinkService.buildLinks(platform, externalId, dto.productUrl);
      product = await this.productModel.create({
        platform,
        url: dto.productUrl,
        externalId,
        title: snapshot.title,
        imageUrl: snapshot.imageUrl,
        appDeepLink: links.appDeepLink,
        appIntentLink: links.appIntentLink,
        isActive: true,
      });

      await this.priceHistoryModel.create({
        productId: product._id,
        price: snapshot.price,
        currency: dto.currency ?? snapshot.currency ?? 'INR',
        available: snapshot.available,
        checkedAt: now,
        source: 'option_a_api',
      });
    }

    const subscription = await this.subscriptionModel.create({
      productId: product._id as Types.ObjectId,
      whatsappNumber: dto.whatsappNumber,
      targetPrice: dto.targetPrice,
      checkIntervalMinutes: dto.checkIntervalMinutes ?? 30,
      alertType: dto.alertType ?? AlertType.BELOW_TARGET,
      nextCheckAt: now,
      isActive: true,
    });

    const latestPrice = await this.getLatestPriceForProduct(String(product._id));
    if (!latestPrice) {
      throw new NotFoundException('Latest price missing for product');
    }

    return { product, subscription, latestPrice };
  }

  async getProducts(): Promise<ProductDocument[]> {
    return this.productModel.find().sort({ createdAt: -1 });
  }

  async getProductById(productId: string): Promise<ProductDocument> {
    const product = await this.productModel.findById(productId);
    if (!product) {
      throw new NotFoundException(`Product ${productId} not found`);
    }
    return product;
  }

  async getPriceHistory(productId: string): Promise<PriceHistoryDocument[]> {
    await this.getProductById(productId);
    return this.priceHistoryModel.find({ productId }).sort({ checkedAt: -1 });
  }

  async getLatestPriceForProduct(productId: string): Promise<PriceHistoryDocument | null> {
    return this.priceHistoryModel.findOne({ productId }).sort({ checkedAt: -1 });
  }

  private detectPlatform(productUrl: string): Platform {
    const host = new URL(productUrl).hostname.toLowerCase();
    if (host.includes('amazon.')) {
      return Platform.AMAZON;
    }
    if (host.includes('flipkart.com')) {
      return Platform.FLIPKART;
    }
    throw new BadRequestException('Unsupported product URL. Only Amazon and Flipkart are supported.');
  }

  private extractExternalId(productUrl: string, platform: Platform): string {
    if (platform === Platform.AMAZON) {
      const asinMatch =
        productUrl.match(/\/dp\/([A-Z0-9]{10})/i) ||
        productUrl.match(/\/gp\/product\/([A-Z0-9]{10})/i);
      if (!asinMatch) {
        throw new BadRequestException('Could not extract Amazon ASIN from URL.');
      }
      return asinMatch[1].toUpperCase();
    }

    const flipkartMatch = productUrl.match(/\/p\/(itm[a-zA-Z0-9]+)/i);
    if (!flipkartMatch) {
      throw new BadRequestException('Could not extract Flipkart product id from URL.');
    }
    return flipkartMatch[1];
  }
}
