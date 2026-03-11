# Price Tracker API (NestJS)

Node.js + NestJS + TypeScript backend for tracking Amazon/Flipkart prices and sending WhatsApp alerts via Twilio.

## Setup

1. Install dependencies:
   - `npm install`
2. Copy `env.example` to `.env` and set real values.
3. Start dev server:
   - `npm run start:dev`

## Database

MongoDB is configured using Mongoose.

- Default URI: `mongodb://127.0.0.1:27017/price_tracker`
- Override using `MONGODB_URI` in `.env`

## Pricing Source (Option A)

This project uses an external product-price provider abstraction (`PriceProviderService`).

- Dev mode default: `PRICE_API_MOCK=true` (mock response)
- Live mode: set `PRICE_API_MOCK=false` and configure:
  - `PRICE_API_BASE_URL`
  - `PRICE_API_KEY`

## WhatsApp Provider

Twilio WhatsApp is integrated through `TwilioWhatsappProvider`.

Required env vars:
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_FROM`

## APIs

- `GET /` - service health
- `POST /products` - add product + subscription
- `GET /products` - list products
- `GET /products/:id` - product + latest price
- `GET /products/:id/history` - price history
- `GET /subscriptions` - list subscriptions
- `PATCH /subscriptions/:id` - update subscription settings
- `DELETE /subscriptions/:id` - stop tracking (soft delete)
- `POST /tracking/run` - trigger due checks manually

### Sample request: add product

`POST /products`

```json
{
  "productUrl": "https://www.amazon.in/dp/B0CHX1W1XY",
  "targetPrice": 65000,
  "checkIntervalMinutes": 30,
  "alertType": "BELOW_TARGET",
  "whatsappNumber": "+919999999999"
}
```

## Notes

- Storage is persistent in MongoDB through Mongoose models (`products`, `subscriptions`, `price_history`).
- Ensure `MONGODB_URI` is valid and credentials are correct (include `authSource` when needed).
