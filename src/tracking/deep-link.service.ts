import { Injectable } from '@nestjs/common';
import { Platform } from '../common/enums/platform.enum';

@Injectable()
export class DeepLinkService {
  buildLinks(
    platform: Platform,
    externalId: string,
    webUrl: string,
  ): { appDeepLink?: string; appIntentLink?: string; webUrl: string } {
    if (platform === Platform.AMAZON) {
      return {
        appDeepLink: `amazon://dp/${externalId}`,
        appIntentLink: `intent://dp/${externalId}#Intent;scheme=amazon;package=in.amazon.mShop.android.shopping;end`,
        webUrl,
      };
    }

    return {
      appDeepLink: `flipkart://product/${externalId}`,
      appIntentLink: `intent://product/${externalId}#Intent;scheme=flipkart;package=com.flipkart.android;end`,
      webUrl,
    };
  }
}
