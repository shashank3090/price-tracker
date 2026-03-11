import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AlertType } from '../../common/enums/alert-type.enum';

export type SubscriptionDocument = HydratedDocument<SubscriptionEntity>;

@Schema({ collection: 'subscriptions', timestamps: true })
export class SubscriptionEntity {
  @Prop({ required: true, type: Types.ObjectId, ref: 'ProductEntity' })
  productId!: Types.ObjectId;

  @Prop({ required: true })
  whatsappNumber!: string;

  @Prop()
  targetPrice?: number;

  @Prop({ required: true, default: 30 })
  checkIntervalMinutes!: number;

  @Prop({ type: String, required: true, enum: AlertType, default: AlertType.BELOW_TARGET })
  alertType!: AlertType;

  @Prop()
  lastNotifiedPrice?: number;

  @Prop()
  lastNotifiedAt?: Date;

  @Prop({ required: true })
  nextCheckAt!: Date;

  @Prop({ default: true })
  isActive!: boolean;
}

export const SubscriptionSchema = SchemaFactory.createForClass(SubscriptionEntity);
SubscriptionSchema.index({ productId: 1, whatsappNumber: 1, isActive: 1 });
