# POD Ops Manager Backend

NestJS + PostgreSQL backend for ops management, order sync, supplier SKU cost mapping, and precomputed P&L reporting.

## Stack

- NestJS 10 + TypeScript
- PostgreSQL + TypeORM migrations
- JWT auth + role guards
- Shopify Admin API sync
- Teeinblue OpenAPI sync
- Excel supplier cost import
- Scheduled cron sync with `@nestjs/schedule`

## Modules

- `auth`, `users`, `tasks`, `platforms`, `orders`, `accounts`, `cash-flow`: existing ops modules.
- `integrations`: Shopify/Teeinblue API clients, retry, normalizers.
- `sync`: manual sync endpoints, Shopify webhooks, cron jobs, DB-backed retry requests.
- `pnl`: precomputed order/item P&L read APIs.
- `suppliers`: supplier SKU cost CRUD and supported supplier list.
- `supplier-import`: Excel upload adapters for Dreamship, FalconPrint-Fulfillment, FlashPOD, LENFUL, Merchize, Printway, SwiftPOD, Zootpop.

## Environment

Copy `.env.example` to `.env` and fill values:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:password@localhost:5432/pod_ops
JWT_SECRET=supersecret123
JWT_REFRESH_SECRET=supersecret123_refresh

SHOPIFY_SHOP_DOMAIN=art-gifts-6342.myshopify.com
SHOPIFY_ACCESS_TOKEN=xxx
SHOPIFY_API_VERSION=2026-01
SHOPIFY_WEBHOOK_SECRET=

TEEINBLUE_API_KEY=xxx
TEEINBLUE_DETAIL_CONCURRENCY=3

APP_BASE_URL=https://your-domain.com
SYNC_CRON_ENABLED=true
```

If `SHOPIFY_WEBHOOK_SECRET` is empty, webhook HMAC verification is skipped. Set it in production.

## Setup

```bash
npm install
npm run migration:run
npm run start:dev
```

Swagger is available at:

```txt
http://localhost:3000/v1/docs
```

All routes are versioned under `/v1`.

## Sync Flow

Shopify is the source for revenue, discounts, shipping, refunds, payment/fulfillment status, tracking, and raw order payloads.

Teeinblue is the source for production/supplier SKU, design URL, customization, campaign, variant color/size, and raw fulfillment payloads.

Dashboard P&L reads only local database tables:

- `orders`
- `order_items`
- `supplier_sku_costs`
- `pnl_items`

It does not call Shopify or Teeinblue in realtime.

Supplier costs are versioned by `effective_from` / `effective_to`. When a new price file is imported, old rows are closed by date instead of being hard-deleted, so historical orders keep using the cost that was valid on the order date.

## Cron Jobs

Cron is enabled unless `SYNC_CRON_ENABLED=false`.

- Teeinblue sync: every 10 minutes.
- Shopify backup sync: every 45 minutes, using `updated_at_min = last_sync - 1 hour`.
- Full reconcile: daily at 02:00, syncing the last 7 days.

## API Examples

Use a JWT token for protected APIs:

```bash
TOKEN="your.jwt.token"
```

Manual Shopify sync:

```bash
curl -X POST http://localhost:3000/v1/sync/shopify \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"updatedAtMin":"2026-05-17T00:00:00.000Z"}'
```

Once the application is running, the Swagger UI documentation is available at:

**`http://localhost:8080/v1/docs`**

Manual Teeinblue sync:

```bash
curl -X POST http://localhost:3000/v1/sync/teeinblue \
  -H "Authorization: Bearer $TOKEN"
```

Sync one Shopify order:

```bash
curl -X POST http://localhost:3000/v1/sync/order/1234567890 \
  -H "Authorization: Bearer $TOKEN"
```

Read P&L orders:

```bash
curl "http://localhost:3000/v1/pnl/orders?page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

Read one P&L order:

```bash
curl http://localhost:3000/v1/pnl/orders/1 \
  -H "Authorization: Bearer $TOKEN"
```

Create supplier SKU cost:

```bash
curl -X POST http://localhost:3000/v1/supplier-sku-costs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"supplierSku":"BCCS3W0XS","supplierName":"SwiftPOD","productType":"T-Shirt","color":"Black","size":"XS","baseCost":7,"shippingCost":4,"additionalShippingCost":1,"currency":"USD","effectiveFrom":"2026-05-01","active":true}'
```

Upload supplier Excel:

```bash
curl -X POST "http://localhost:3000/v1/supplier-imports/swiftpod/upload?mode=merge&effectiveFrom=2026-05-01" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@NhaCung/SwiftPOD Jollimate Catalog.xlsx"
```

Use `mode=replace` to close current rows for that supplier that are missing from the uploaded file, starting from `effectiveFrom`. It preserves older cost versions for previous orders.

List supported suppliers:

```bash
curl http://localhost:3000/v1/suppliers \
  -H "Authorization: Bearer $TOKEN"
```

Shopify webhook example:

```bash
curl -X POST http://localhost:3000/v1/webhooks/shopify/orders-updated \
  -H "Content-Type: application/json" \
  -d '{"id":1234567890}'
```

## P&L Formula

```txt
profit =
  revenue
  + shipping_revenue
  - discount_allocated
  - refund_allocated
  - product_cost
  - shipping_cost
  - payment_fee
  - ad_cost
  - app_fee
```

`payment_fee`, `ad_cost`, and `app_fee` default to `0` in this phase.

Supplier SKU priority:

```txt
Teeinblue line_items[].variant.sku
  -> properties._tib_fulfilled_sku
  -> line_items[].sku
```

## Useful Commands

```bash
npm run build
npm test
npm run migration:run
npm run migration:revert
```
"# pod-soft-api" 
