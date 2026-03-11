import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { Platform } from '../common/enums/platform.enum';
import { ProductSnapshot } from '../common/models';

interface FetchSnapshotInput {
  platform: Platform;
  productUrl: string;
  externalId: string;
}

interface ProviderResponse {
  title: string;
  price: number;
  currency?: string;
  available?: boolean;
  imageUrl?: string;
}

@Injectable()
export class PriceProviderService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async fetchProductSnapshot(input: FetchSnapshotInput): Promise<ProductSnapshot> {
    const mockEnabled = this.configService.get<string>('PRICE_API_MOCK', 'true') === 'true';
    if (mockEnabled) {
      return this.mockSnapshot(input);
    }

    const baseUrl = this.configService.get<string>('PRICE_API_BASE_URL');
    const apiKey = this.configService.get<string>('PRICE_API_KEY');
    if (!baseUrl || !apiKey) {
      throw new ServiceUnavailableException(
        'PRICE_API_BASE_URL and PRICE_API_KEY are required when PRICE_API_MOCK=false.',
      );
    }

    const timeout = Number(this.configService.get<string>('PRICE_API_TIMEOUT_MS', '8000'));

    const response = await lastValueFrom(
      this.httpService.get<ProviderResponse>(`${baseUrl}/price`, {
        params: {
          platform: input.platform,
          url: input.productUrl,
          externalId: input.externalId,
        },
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        timeout,
      }),
    );

    if (!response.data?.title || typeof response.data?.price !== 'number') {
      throw new ServiceUnavailableException('Price provider returned invalid product payload.');
    }

    return {
      title: response.data.title,
      price: response.data.price,
      currency: response.data.currency ?? 'INR',
      available: response.data.available ?? true,
      imageUrl: response.data.imageUrl,
    };
  }

  private mockSnapshot(input: FetchSnapshotInput): ProductSnapshot {
    const seed = [...input.externalId].reduce((sum, c) => sum + c.charCodeAt(0), 0);
    const price = 10000 + (seed % 50000);
    const titlePrefix = input.platform === Platform.AMAZON ? 'Amazon Product' : 'Flipkart Product';

    return {
      title: `${titlePrefix} ${input.externalId}`,
      price,
      currency: 'INR',
      available: true,
    };
  }
}
