const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const SEED_MARKER = "dashboard_amazon_comparison_seed";
const DEMO_SKU = "AMZ-DEMO-TEE";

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

function yearFactor(year) {
  if (year === 2024) return 0.82;
  if (year === 2025) return 1;
  return 1.24;
}

function demoDatesForMonth(month) {
  if (month === 5) return [24, 25, 26, 27, 28];
  return [8, 18, 26];
}

function buildOrders() {
  const rows = [];

  for (const year of [2024, 2025, 2026]) {
    for (const month of [1, 2, 3, 4, 5]) {
      demoDatesForMonth(month).forEach((day, index) => {
        const factor = yearFactor(year);
        const monthLift = month * 2.35;
        const dateLift = index * 3.2;
        const revenue = money((31.95 + monthLift + dateLift) * factor);
        const orderCode = `AMZ-DEMO-${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}-${index + 1}`;

        rows.push({
          year,
          month,
          day,
          date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
          orderCode,
          platformOrderId: orderCode.replace("AMZ-DEMO-", "amazon-demo-"),
          platformOrderName: `AMZ-${year}-${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}-${index + 1}`,
          customerName: `Amazon Demo Customer ${year}-${month}-${index + 1}`,
          revenue,
          adSpend: money(revenue * (0.14 + index * 0.012)),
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
      WHERE order_code LIKE 'AMZ-DEMO-%'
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
         OR supplier_sku = $2
         OR raw_source ->> 'seed' = $1
    `,
    [SEED_MARKER, DEMO_SKU],
  );

  return {
    deletedOrders: orderIds.length,
  };
}

async function ensureAmazonPlatform(client) {
  const result = await client.query(
    `
      INSERT INTO platforms (platform_name, is_deleted)
      VALUES ('Amazon', false)
      ON CONFLICT (platform_name)
      DO UPDATE SET is_deleted = false, deleted_at = NULL
      RETURNING id
    `,
  );
  return Number(result.rows[0].id);
}

async function seedSupplierCost(client) {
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
        'Amazon Demo Supplier',
        'T-Shirt',
        'Mixed',
        'Unisex',
        13.50,
        4.25,
        0,
        'USD',
        '2024-01-01',
        NULL,
        true,
        $4::jsonb
      )
    `,
    [
      SEED_MARKER,
      `${SEED_MARKER}:${DEMO_SKU}:2024-01-01`,
      DEMO_SKU,
      JSON.stringify({ seed: SEED_MARKER }),
    ],
  );
}

async function seedData(client) {
  await clearSeed(client);
  const platformId = await ensureAmazonPlatform(client);
  await seedSupplierCost(client);

  const orders = buildOrders();

  for (const order of orders) {
    const rawPlatform = {
      seed: SEED_MARKER,
      platform: "amazon",
      period: `${order.year}-${String(order.month).padStart(2, "0")}`,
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
          $1, 'amazon', $2, $3, $4, $3, 'paid', 'fulfilled', 'USD', $5,
          $6, 'Seattle, WA, US', $7, $7, $7, 0, 0, 0, 0, 'Fulfilled',
          NOW(), NOW(), $8::jsonb, false
        )
        RETURNING id
      `,
      [
        platformId,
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
          $1, $2, 'Amazon Demo T-Shirt', 1, $3, $4, $4, $5::jsonb, false
        )
      `,
      [
        orderId,
        `${order.platformOrderId}-line-1`,
        order.revenue,
        DEMO_SKU,
        JSON.stringify(rawPlatform),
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
          $1, 'Amazon Ads', 'Amazon', 'Amazon Store', $2, $3, 'USD',
          $4, $5, $6::jsonb, false
        )
      `,
      [
        order.date,
        `AMZ-DEMO-${order.year}-${String(order.month).padStart(2, "0")}`,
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
  };
}

async function main() {
  const action = process.argv[2] || "seed";
  if (!["seed", "clear"].includes(action)) {
    throw new Error("Usage: node scripts/dashboard-amazon-demo-data.js [seed|clear]");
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
