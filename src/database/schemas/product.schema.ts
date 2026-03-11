import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Platform } from '../../common/enums/platform.enum';

export type ProductDocument = HydratedDocument<ProductEntity>;

@Schema({ collection: 'products', timestamps: true })
export class ProductEntity {
  @Prop({ type: String, required: true, enum: Platform })
  platform!: Platform;

  @Prop({ required: true })
  url!: string;

  @Prop({ required: true })
  externalId!: string;

  @Prop({ required: true })
  title!: string;

  @Prop()
  imageUrl?: string;

  @Prop()
  appDeepLink?: string;

  @Prop()
  appIntentLink?: string;

  @Prop({ default: true })
  isActive!: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(ProductEntity);
ProductSchema.index({ platform: 1, externalId: 1 }, { unique: true });
