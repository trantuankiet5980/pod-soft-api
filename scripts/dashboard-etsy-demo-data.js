const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const SEED_MARKER = "dashboard_etsy_ytd_seed";
const PLATFORM_NAME = "Etsy";
const PLATFORM_CODE = "etsy";
const DEMO_SKUS = [
  {
    sku: "ETS-DEMO-POSTER",
    title: "Etsy Demo Art Poster",
    productType: "Poster",
    color: "Mixed",
    size: "A3",
    baseCost: 7.2,
    shippingCost: 4.15,
    revenueBase: 28.95,
  },
  {
    sku: "ETS-DEMO-MUG",
    title: "Etsy Demo Ceramic Mug",
    productType: "Mug",
    color: "White",
    size: "11oz",
    baseCost: 6.35,
    shippingCost: 4.55,
    revenueBase: 24.95,
  },
  {
    sku: "ETS-DEMO-SHIRT",
    title: "Etsy Demo Graphic Shirt",
    productType: "T-Shirt",
    color: "Heather",
    size: "Unisex",
    baseCost: 10.8,
    shippingCost: 4.75,
    revenueBase: 34.95,
  },
];

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return {};

  return fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .reduce((env, line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return env;

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex < 0) return env;

      const key = trimmed.slice(0, separatorIndex).trim();
      const rawValue = trimmed.slice(separatorIndex + 1).trim();
      env[key] = rawValue.replace(/^["']|["']$/g, "");
      return env;
    }, {});
}

function money(value) {
  return Number(value.toFixed(2));
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function clampDay(year, month, day) {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return Math.min(Math.max(day, 1), lastDay);
}

function sameDateInYear(source, year) {
  return new Date(year, source.getMonth(), clampDay(year, source.getMonth(), source.getDate()));
}

function daysForMonth(year, month, endDate) {
  const baseDays = [3, 10, 17, 24, 28];
  if (month === endDate.getMonth()) {
    baseDays.push(endDate.getDate());
    if (endDate.getDate() > 1) baseDays.push(endDate.getDate() - 1);
  }

  return Array.from(new Set(baseDays))
    .map((day) => clampDay(year, month, day))
    .filter((day) => new Date(year, month, day) <= endDate)
    .sort((left, right) => left - right);
}

function buildOrders() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();
  const previousYear = currentYear - 1;
  const ranges = [
    { year: previousYear, endDate: sameDateInYear(today, previousYear), factor: 0.88 },
    { year: currentYear, endDate: today, factor: 1.12 },
  ];
  const rows = [];

  for (const range of ranges) {
    for (let month = 0; month <= range.endDate.getMonth(); month += 1) {
      daysForMonth(range.year, month, range.endDate).forEach((day, index) => {
        const sku = DEMO_SKUS[(month + index) % DEMO_SKUS.length];
        const date = new Date(range.year, month, day);
        const monthLift = (month + 1) * 1.65;
        const dayLift = index * 2.15;
        const revenue = money((sku.revenueBase + monthLift + dayLift) * range.factor);
        const baseCost = money(sku.baseCost);
        const shippingCost = money(sku.shippingCost);
        const adSpend = money(revenue * (0.095 + ((month + index) % 4) * 0.012));
        const grossProfit = money(revenue - baseCost - shippingCost);
        const orderCode = `ETS-DEMO-${range.year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}-${index + 1}`;

        rows.push({
          date: dateKey(date),
          year: range.year,
          month: month + 1,
          orderCode,
          platformOrderId: orderCode.replace("ETS-DEMO-", "etsy-demo-"),
          platformOrderName: `ETS-${range.year}-${String(month + 1).padStart(2, "0")}${String(day).padStart(2, "0")}-${index + 1}`,
          customerName: `Etsy Demo Customer ${range.year}-${month + 1}-${index + 1}`,
          revenue,
          adSpend,
          baseCost,
          shippingCost,
          grossProfit,
          sku,
        });
      });
    }
  }

  return rows;
}

async function clearSeed(client) {
  const orderIdsResult = await client.query(
    `
      SELECT id
      FROM orders
      WHERE order_code LIKE 'ETS-DEMO-%'
         OR raw_platform ->> 'seed' = $1
    `,
    [SEED_MARKER],
  );
  const orderIds = orderIdsResult.rows.map((row) => Number(row.id));

  if (orderIds.length) {
    await client.query("DELETE FROM order_finances WHERE order_id = ANY($1)", [orderIds]);
    await client.query("DELETE FROM order_items WHERE order_id = ANY($1)", [orderIds]);
    await client.query("DELETE FROM orders WHERE id = ANY($1)", [orderIds]);
  }

  await client.query(
    `
      DELETE FROM ad_spends
      WHERE source = $1
         OR raw_source ->> 'seed' = $1
         OR note ILIKE $2
    `,
    [SEED_MARKER, `%${SEED_MARKER}%`],
  );

  await client.query(
    `
      DELETE FROM supplier_sku_costs
      WHERE source_key = $1
         OR supplier_sku = ANY($2)
         OR raw_source ->> 'seed' = $1
    `,
    [SEED_MARKER, DEMO_SKUS.map((item) => item.sku)],
  );

  return {
    deletedOrders: orderIds.length,
  };
}

async function ensureEtsyPlatform(client) {
  const result = await client.query(
    `
      INSERT INTO platforms (platform_name, is_deleted)
      VALUES ($1, false)
      ON CONFLICT (platform_name)
      DO UPDATE SET is_deleted = false, deleted_at = NULL
      RETURNING id
    `,
    [PLATFORM_NAME],
  );
  return Number(result.rows[0].id);
}

async function seedSupplierCosts(client) {
  for (const item of DEMO_SKUS) {
    await client.query(
      `
        INSERT INTO supplier_sku_costs (
          source_key,
          version_key,
          supplier_sku,
          supplier_name,
          product_type,
          color,
          size,
          base_cost,
          shipping_cost,
          additional_shipping_cost,
          currency,
          effective_from,
          effective_to,
          active,
          raw_source
        )
        VALUES (
          $1,
          $2,
          $3,
          'Etsy Demo Supplier',
          $4,
          $5,
          $6,
          $7,
          $8,
          0,
          'USD',
          '2025-01-01',
          NULL,
          true,
          $9::jsonb
        )
      `,
      [
        SEED_MARKER,
        `${SEED_MARKER}:${item.sku}:2025-01-01`,
        item.sku,
        item.productType,
        item.color,
        item.size,
        item.baseCost,
        item.shippingCost,
        JSON.stringify({ seed: SEED_MARKER, platform: PLATFORM_CODE }),
      ],
    );
  }
}

async function seedData(client) {
  await clearSeed(client);
  const platformId = await ensureEtsyPlatform(client);
  await seedSupplierCosts(client);

  const orders = buildOrders();

  for (const order of orders) {
    const rawPlatform = {
      seed: SEED_MARKER,
      platform: PLATFORM_CODE,
      period: `${order.year}-${String(order.month).padStart(2, "0")}`,
      grossProfit: order.grossProfit,
    };
    const insertedOrder = await client.query(
      `
        INSERT INTO orders (
          platform_id,
          platform_code,
          platform_order_id,
          platform_order_name,
          order_code,
          order_name,
          financial_status,
          fulfillment_status,
          currency,
          order_date,
          customer_name,
          shipping_address,
          total_revenue,
          subtotal_price,
          total_price,
          shipping_price,
          discount_total,
          refund_total,
          tax_total,
          status,
          platform_updated_at,
          last_platform_sync_at,
          raw_platform,
          is_deleted
        )
        VALUES (
          $1, $2, $3, $4, $5, $4, 'paid', 'fulfilled', 'USD', $6,
          $7, 'Brooklyn, NY, US', $8, $8, $8, 0, 0, 0, 0, 'Fulfilled',
          NOW(), NOW(), $9::jsonb, false
        )
        RETURNING id
      `,
      [
        platformId,
        PLATFORM_CODE,
        order.platformOrderId,
        order.platformOrderName,
        order.orderCode,
        order.date,
        order.customerName,
        order.revenue,
        JSON.stringify(rawPlatform),
      ],
    );
    const orderId = Number(insertedOrder.rows[0].id);

    await client.query(
      `
        INSERT INTO order_items (
          order_id,
          platform_line_item_id,
          title,
          quantity,
          price,
          platform_sku,
          supplier_sku,
          raw_platform,
          is_deleted
        )
        VALUES (
          $1, $2, $3, 1, $4, $5, $5, $6::jsonb, false
        )
      `,
      [
        orderId,
        `${order.platformOrderId}-line-1`,
        order.sku.title,
        order.revenue,
        order.sku.sku,
        JSON.stringify(rawPlatform),
      ],
    );

    await client.query(
      `
        INSERT INTO order_finances (
          order_id,
          base_cost,
          ads_cost,
          shipping_cost,
          other_cost,
          net_profit
        )
        VALUES ($1, $2, $3, $4, 0, $5)
      `,
      [
        orderId,
        order.baseCost,
        order.adSpend,
        order.shippingCost,
        money(order.revenue - order.baseCost - order.shippingCost - order.adSpend),
      ],
    );

    await client.query(
      `
        INSERT INTO ad_spends (
          spend_date,
          channel,
          platform,
          store,
          campaign_id,
          amount,
          currency,
          note,
          source,
          raw_source,
          is_deleted
        )
        VALUES (
          $1, 'Etsy Ads', $2, 'Etsy Demo Store', $3, $4, 'USD',
          $5, $6, $7::jsonb, false
        )
      `,
      [
        order.date,
        PLATFORM_NAME,
        `ETS-DEMO-${order.year}-${String(order.month).padStart(2, "0")}`,
        order.adSpend,
        `Demo data for dashboard comparison - ${SEED_MARKER}`,
        SEED_MARKER,
        JSON.stringify(rawPlatform),
      ],
    );
  }

  return {
    insertedOrders: orders.length,
    insertedAdSpends: orders.length,
    insertedSupplierSkus: DEMO_SKUS.length,
  };
}

async function main() {
  const action = process.argv[2] || "seed";
  if (!["seed", "clear"].includes(action)) {
    throw new Error("Usage: node scripts/dashboard-etsy-demo-data.js [seed|clear]");
  }

  const env = { ...loadEnv(), ...process.env };
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required");
  }

  const client = new Client({ connectionString: env.DATABASE_URL });
  await client.connect();

  try {
    await client.query("BEGIN");
    const result = action === "seed"
      ? await seedData(client)
      : await clearSeed(client);
    await client.query("COMMIT");
    console.log(JSON.stringify({ action, marker: SEED_MARKER, ...result }, null, 2));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
