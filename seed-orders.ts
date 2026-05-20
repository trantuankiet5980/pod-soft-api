import { DataSource } from "typeorm";
import { Platform } from "./src/modules/platforms/entities/platform.entity";
import { Order } from "./src/modules/orders/entities/order.entity";
import { OrderFinance } from "./src/modules/orders/entities/order-finance.entity";
import * as dotenv from "dotenv";

dotenv.config();

const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL || "postgresql://postgres:password@192.168.1.128:5432/postgres_db",
  entities: [Platform, Order, OrderFinance],
  synchronize: false,
});

async function seedOrders() {
  await AppDataSource.initialize();
  console.log("Database connected.");

  // Clean orders
  await AppDataSource.query(`TRUNCATE TABLE "order_finances" CASCADE`);
  await AppDataSource.query(`TRUNCATE TABLE "orders" CASCADE`);
  console.log("Orders truncated.");

  const platformRepo = AppDataSource.getRepository(Platform);
  const orderRepo = AppDataSource.getRepository(Order);
  const financeRepo = AppDataSource.getRepository(OrderFinance);

  const shopify = await platformRepo.findOne({ where: { platformName: "Shopify" } });
  const amazon = await platformRepo.findOne({ where: { platformName: "Amazon" } });

  if (!shopify || !amazon) {
    console.error("Please run seed.ts first to create platforms.");
    process.exit(1);
  }

  const today = new Date();
  
  // We need totalCashOut = ~312240
  // totalCashOut = base + ads + shipping + other

  const createOrder = async (p: any, code: string, rev: number, base: number, ads: number, ship: number, other: number) => {
    const order = await orderRepo.save({
      platform: p,
      orderCode: code,
      orderDate: today,
      customerName: "Demo Customer",
      totalRevenue: rev,
      status: "Processing"
    });

    await financeRepo.save({
      orderId: order.id,
      baseCost: base,
      adsCost: ads,
      shippingCost: ship,
      otherCost: other,
      netProfit: rev - (base + ads + ship + other)
    });
  };

  // Create a few massive orders to hit the target
  await createOrder(shopify, "ORD-1001", 150000, 50000, 20000, 15000, 5000); // Cost: 90000
  await createOrder(shopify, "ORD-1002", 180000, 60000, 25000, 18000, 7000); // Cost: 110000
  await createOrder(amazon, "ORD-1003", 200000, 70000, 15000, 22240, 5000); // Cost: 112240

  // Total cost = 90000 + 110000 + 112240 = 312240. Exact match!

  console.log("Orders seeded.");
  await AppDataSource.destroy();
}

seedOrders().catch((err) => {
  console.error("Seeding orders failed:", err);
});
