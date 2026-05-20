import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "../src/app.module";
import { JwtAuthGuard } from "../src/modules/auth/guards/jwt-auth.guard";
import { ExecutionContext } from "@nestjs/common";
import { RolesGuard } from "../src/modules/auth/guards/roles.guard";

describe("CashFlow API (e2e)", () => {
  let app: INestApplication;
  let transactionId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      // Mock AuthGuard để bỏ qua xác thực JWT trong môi trường test
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest();
          req.user = { id: 1, email: "test@podsoft.vn", roles: ["admin"] };
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({
        canActivate: () => true,
      })
      .compile();

    app = moduleFixture.createNestApplication();

    // Áp dụng chung các config như file main.ts
    app.setGlobalPrefix("v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("Dashboard Endpoints", () => {
    it("/v1/cash-flow/dashboard/summary (GET)", () => {
      return request(app.getHttpServer())
        .get("/v1/cash-flow/dashboard/summary")
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("totalCashIn");
          expect(res.body).toHaveProperty("totalCashOut");
          expect(res.body).toHaveProperty("availableBalance");
        });
    });

    it("/v1/cash-flow/dashboard/shopify-pipeline (GET)", () => {
      return request(app.getHttpServer())
        .get("/v1/cash-flow/dashboard/shopify-pipeline")
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("customerPaid");
          expect(res.body).toHaveProperty("pendingShopify");
        });
    });

    it("/v1/cash-flow/dashboard/marketplace-pipeline (GET)", () => {
      return request(app.getHttpServer())
        .get("/v1/cash-flow/dashboard/marketplace-pipeline")
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBeTruthy();
        });
    });
  });

  describe("Transactions Endpoints", () => {
    let platformId = 1;

    beforeAll(async () => {
      // Find an existing platform to use as a valid foreign key
      const res = await request(app.getHttpServer())
        .get("/v1/platforms")
        .expect(200);
      if (res.body?.data && res.body.data.length > 0) {
        platformId = res.body.data[0].id;
      } else {
        // Create one if none exists
        const createRes = await request(app.getHttpServer())
          .post("/v1/platforms")
          .send({ platformName: "Shopify Test" });
        if (createRes.body && createRes.body.id) {
          platformId = createRes.body.id;
        }
      }
    });

    it("/v1/cash-flow/transactions (POST) - Create a new transaction", () => {
      const payload = {
        txnCode: `TXN-JEST-${Date.now()}`,
        platformId: platformId,
        amount: 500,
        currentStatus: "in_transit",
      };

      return request(app.getHttpServer())
        .post("/v1/cash-flow/transactions")
        .send(payload)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty("id");
          expect(res.body.txnCode).toEqual(payload.txnCode);
          expect(res.body.amount).toEqual(payload.amount);
          transactionId = res.body.id; // Lưu id để test xoá
        });
    });

    it("/v1/cash-flow/transactions (GET) - Get list with pagination", () => {
      return request(app.getHttpServer())
        .get("/v1/cash-flow/transactions?page=1&limit=10")
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("data");
          expect(res.body).toHaveProperty("total");
          expect(res.body).toHaveProperty("page", 1);
          expect(Array.isArray(res.body.data)).toBeTruthy();
        });
    });

    it("/v1/cash-flow/transactions/:id/status (PATCH) - Update status", async () => {
      // Bỏ qua nếu POST ở trên lỗi (chưa có transactionId)
      if (!transactionId) return;

      return request(app.getHttpServer())
        .patch(`/v1/cash-flow/transactions/${transactionId}/status`)
        .send({ status: "arrived" })
        .expect(200)
        .expect((res) => {
          expect(res.body.currentStatus).toEqual("arrived");
        });
    });

    it("/v1/cash-flow/transactions/:id (DELETE) - Delete transaction", async () => {
      if (!transactionId) return;

      return request(app.getHttpServer())
        .delete(`/v1/cash-flow/transactions/${transactionId}`)
        .expect(204);
    });
  });
});
