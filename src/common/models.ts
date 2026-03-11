import { AlertType } from './enums/alert-type.enum';
import { Platform } from './enums/platform.enum';

export interface Product {
  id: string;
  platform: Platform;
  url: string;
  externalId: string;
  title: string;
  imageUrl?: string;
  appDeepLink?: string;
  appIntentLink?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductSubscription {
  id: string;
  productId: string;
  whatsappNumber: string;
  targetPrice?: number;
  checkIntervalMinutes: number;
  alertType: AlertType;
  lastNotifiedPrice?: number;
  lastNotifiedAt?: Date;
  nextCheckAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PriceHistory {
  id: string;
  productId: string;
  price: number;
  currency: string;
  available: boolean;
  checkedAt: Date;
  source: string;
}

export interface ProductSnapshot {
  title: string;
  price: number;
  currency: string;
  available: boolean;
  imageUrl?: string;
}
