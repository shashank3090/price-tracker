# Price Tracker (Node.js + NestJS) - Initial Documentation

This project tracks product prices (starting with Amazon and Flipkart) and sends WhatsApp alerts when a product reaches a target price or when the price drops.

Selected implementation choices for this project:
- Price source: Option A (external product scraping/API provider abstraction)
- WhatsApp provider: Twilio WhatsApp API

---

## 1) How to add products for tracking (Amazon + Flipkart)

### Goal
Allow a user to submit a product URL and tracking rules, then store normalized product details so the system can monitor price over time.

### Input from user
When adding a product, collect:

- Product URL (Amazon or Flipkart)
- Target price (optional but recommended)
- Currency (INR by default)
- Check frequency (e.g., every 30 minutes, 1 hour, etc.)
- Alert preference:
  - Alert on any drop
  - Alert when below target
  - Alert on both

### Product add flow
1. User submits URL to `POST /products`.
2. System validates:
   - URL format
   - Domain is supported (`amazon.*`, `flipkart.com`)
3. Detect platform (`AMAZON` or `FLIPKART`).
4. Extract product identity:
   - Amazon: ASIN from URL
   - Flipkart: product slug + identifier from URL if available
5. Fetch initial product data:
   - Title
   - Current price
   - Availability
   - Product image (optional)
6. Save product and create first `PriceHistory` record.
7. Return tracking ID to user.

### How to fetch product price (recommended approach)

#### Option A (preferred): Use a scraping/API provider
Use a third-party product data API that supports Amazon and Flipkart. This reduces anti-bot failures and maintenance.

Pros:
- More stable
- Faster to implement
- Less legal/technical risk than custom scraping

Cons:
- Paid usage at scale

#### Option B: Build custom scrapers
Use `axios` + `cheerio` or headless browser (`playwright`/`puppeteer`) per platform.

Pros:
- Full control
- No vendor dependency

Cons:
- Frequent breakages due to HTML changes
- Anti-bot/captcha issues
- Higher maintenance effort

### URL parsing examples (high-level)

- Amazon examples:
  - `https://www.amazon.in/dp/B0XXXXXXX`
  - `https://www.amazon.in/.../dp/B0XXXXXXX/...`
  - Extract `B0XXXXXXX` as ASIN

- Flipkart examples:
  - `https://www.flipkart.com/.../p/itmXXXXXXXX`
  - Extract product identifier (`itm...`) and canonical URL

### Deep link generation for app-open behavior

When user clicks the link in WhatsApp, it should try to open the shopping app first, then fall back to web URL.

- Store and generate these links per product:
  - `webUrl` (always present)
  - `appDeepLink` (preferred for mobile app open)
  - `appIntentLink` (optional Android fallback)

Recommended deep-link strategy:
- Amazon product:
  - Use ASIN-based app link (example pattern): `amazon://dp/<ASIN>`
  - Keep fallback web URL: `https://www.amazon.in/dp/<ASIN>`
- Flipkart product:
  - Use product URL-based app deep link if available from Flipkart app scheme.
  - Keep fallback web URL: canonical `https://www.flipkart.com/.../p/<productId>`

Important:
- Deep-link schemes can change over time by platform/app version.
- Keep deep-link generation behind a `DeepLinkService` so it can be updated without affecting notification logic.

### Suggested database entities for product onboarding

- `User`
  - `id`, `name`, `whatsappNumber`, `timezone`
- `Product`
  - `id`, `platform`, `url`, `externalId`, `title`, `imageUrl`, `appDeepLink`, `appIntentLink`, `isActive`
- `ProductSubscription`
  - `id`, `userId`, `productId`, `targetPrice`, `checkIntervalMinutes`, `alertType`, `lastNotifiedPrice`
- `PriceHistory`
  - `id`, `productId`, `price`, `currency`, `available`, `checkedAt`, `source`

---

## 2) Where and how we can track prices

### Tracking architecture (NestJS modules)

- `products` module: add/manage tracked products
- `tracking` module: scheduled checks + platform handlers
- `notifications` module: WhatsApp alerts
- `users` module: user profile and phone number

### Scheduler strategy
Use `@nestjs/schedule` with cron jobs or interval jobs:

- Every X minutes:
  1. Load active subscriptions due for check
  2. Group by platform to optimize calls
  3. Fetch latest price
  4. Save `PriceHistory`
  5. Evaluate alert rules
  6. Queue WhatsApp notifications if conditions match

### Price change logic
For each subscription:

- If `alertType = BELOW_TARGET`:
  - Notify when `currentPrice <= targetPrice`
- If `alertType = PRICE_DROP`:
  - Notify when `currentPrice < previousPrice`
- If `alertType = BOTH`:
  - Apply both rules

To avoid spam:
- Use cooldown window (e.g., no repeat alert for same condition within 12 hours)
- Store `lastNotifiedPrice` and `lastNotifiedAt`

### Where user can track status

Provide REST endpoints first, then UI later:

- `GET /products` - all products tracked by user
- `GET /products/:id` - product details + latest price
- `GET /products/:id/history` - price timeline
- `PATCH /subscriptions/:id` - update target/check interval
- `DELETE /subscriptions/:id` - stop tracking

For first phase, this can be viewed through:
- Swagger/OpenAPI (`/api`) in NestJS
- Postman collection

Later:
- Simple web dashboard (Next.js/NestJS rendered UI)

---

## 3) How to send messages through WhatsApp

### Recommended provider options

#### Option A (recommended): WhatsApp Cloud API (Meta)
Direct official API from Meta.

Requirements:
- Meta Developer account
- WhatsApp Business account
- Phone number ID
- Access token
- Approved message templates (for certain message types)

#### Option B: Twilio WhatsApp API
Simpler onboarding and good DX, but adds third-party cost.

### Notification flow
1. Tracking module detects alert condition.
2. Create notification job (queue).
3. Notifications module builds links (`appDeepLink` + fallback `webUrl`) and sends WhatsApp message.
4. Save delivery status (sent/failed).
5. Retry on temporary failure (with backoff).

### Message format example

```
Price Alert!
Product: Apple iPhone 15 (128GB)
Current Price: Rs 64,999
Target Price: Rs 65,000
Store: Amazon
Open in app: amazon://dp/B0XXXXXXX
Fallback web link: https://www.amazon.in/dp/B0XXXXXXX
Checked at: 2026-03-11 17:00 IST
```

For Flipkart alerts, use the same structure:
- `Open in app: <flipkart app deep link>`
- `Fallback web link: https://www.flipkart.com/.../p/itmXXXXXXXX`

### Suggested implementation in NestJS

- `whatsapp.provider.ts`
  - `sendTextMessage(to: string, body: string)`
- `notifications.service.ts`
  - Build message from product + subscription data
  - Attach app deep link + web fallback link
  - Call WhatsApp provider
  - Handle success/failure logs

- `deep-link.service.ts`
  - `buildAmazonDeepLink(asin: string)`
  - `buildFlipkartDeepLink(productId: string, webUrl: string)`
  - `buildFallbackWebUrl(product: Product)`

Use `.env` for secrets:

- `WHATSAPP_PROVIDER=meta|twilio`
- `WHATSAPP_TOKEN=...`
- `WHATSAPP_PHONE_NUMBER_ID=...`
- `TWILIO_ACCOUNT_SID=...`
- `TWILIO_AUTH_TOKEN=...`

---

## Suggested Phase 1 Scope (MVP)

1. Support one user + one WhatsApp number.
2. Add product via URL (Amazon/Flipkart).
3. Track every 30 or 60 minutes.
4. Send alert only for "below target price".
5. Provide history endpoint and Swagger docs.

---

## Risks and notes

- Amazon/Flipkart anti-bot systems may block frequent scraping.
- Prefer API provider for reliability.
- Respect each platform's terms of service.
- WhatsApp template approval can affect production messaging.

---

## Next implementation steps

1. Initialize NestJS app with modules: `products`, `tracking`, `notifications`.
2. Setup DB (PostgreSQL + Prisma/TypeORM).
3. Implement URL parser service for Amazon/Flipkart.
4. Implement one price source (API provider first).
5. Add scheduler and price history persistence.
6. Integrate WhatsApp provider and send first live test message.
7. Validate deep-link behavior on Android and iOS (app installed / app not installed).
