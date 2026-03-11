import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SubscriptionDocument,
  SubscriptionEntity,
} from '../database/schemas/subscription.schema';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectModel(SubscriptionEntity.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  getAll(): Promise<SubscriptionDocument[]> {
    return this.subscriptionModel.find().sort({ createdAt: -1 });
  }

  async getById(subscriptionId: string): Promise<SubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(subscriptionId);
    if (!subscription) {
      throw new NotFoundException(`Subscription ${subscriptionId} not found`);
    }
    return subscription;
  }

  async update(subscriptionId: string, dto: UpdateSubscriptionDto): Promise<SubscriptionDocument> {
    const subscription = await this.getById(subscriptionId);

    if (dto.targetPrice !== undefined) {
      subscription.targetPrice = dto.targetPrice;
    }
    if (dto.checkIntervalMinutes !== undefined) {
      subscription.checkIntervalMinutes = dto.checkIntervalMinutes;
      subscription.nextCheckAt = new Date();
    }
    if (dto.alertType !== undefined) {
      subscription.alertType = dto.alertType;
    }
    if (dto.isActive !== undefined) {
      subscription.isActive = dto.isActive;
    }
    await subscription.save();
    return subscription;
  }

  async remove(subscriptionId: string): Promise<{ deleted: boolean }> {
    const subscription = await this.getById(subscriptionId);
    subscription.isActive = false;
    await subscription.save();
    return { deleted: true };
  }
}
