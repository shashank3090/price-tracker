import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PriceHistoryDocument = HydratedDocument<PriceHistoryEntity>;

@Schema({ collection: 'price_history', timestamps: false })
export class PriceHistoryEntity {
  @Prop({ required: true, type: Types.ObjectId, ref: 'ProductEntity' })
  productId!: Types.ObjectId;

  @Prop({ required: true })
  price!: number;

  @Prop({ required: true, default: 'INR' })
  currency!: string;

  @Prop({ required: true, default: true })
  available!: boolean;

  @Prop({ required: true, default: () => new Date() })
  checkedAt!: Date;

  @Prop({ required: true, default: 'option_a_api' })
  source!: string;
}

export const PriceHistorySchema = SchemaFactory.createForClass(PriceHistoryEntity);
PriceHistorySchema.index({ productId: 1, checkedAt: -1 });
