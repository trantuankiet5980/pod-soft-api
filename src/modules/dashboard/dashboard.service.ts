import { BadRequestException, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import {
  DashboardOverviewResponseDto,
  DashboardPlatformBreakdownDto,
  DashboardRefreshResponseDto,
  DashboardSummaryDto,
  DashboardTrendPointDto,
} from "./dto/dashboard-overview-response.dto";
import {
  DashboardQueryDto,
  DashboardRefreshDto,
  DashboardTimeRange,
} from "./dto/dashboard-query.dto";

interface SummaryRow {
  orders: string | number | null;
  revenue: string | number | null;
  refund_amount: string | number | null;
  product_cost: string | number | null;
  shipping_cost: string | number | null;
  allocated_ad_cost: string | number | null;
  recorded_ad_spend: string | number | null;
  gross_profit: string | number | null;
  net_profit: string | number | null;
  refunded_orders: string | number | null;
  processing_orders: string | number | null;
  fulfilled_orders: string | number | null;
  issue_orders: string | number | null;
  qc_pending_orders: string | number | null;
  qc_failed_orders: string | number | null;
  last_calculated_at: Date | string | null;
}

interface TrendRow {
  date: string;
  orders: string | number | null;
  revenue: string | number | null;
  refund_amount: string | number | null;
  recorded_ad_spend: string | number | null;
  gross_profit: string | number | null;
  net_profit: string | number | null;
}

interface PlatformRow {
  platform_key: string;
  platform_name: string;
  orders: string | number | null;
  revenue: string | number | null;
  refunded_orders: string | number | null;
  recorded_ad_spend: string | number | null;
  gross_profit: string | number | null;
  net_profit: string | number | null;
}

@Injectable()
export class DashboardService {
  private readonly defaultTimeZone =
    process.env.APP_TIMEZONE || "America/Los_Angeles";

  constructor(private readonly dataSource: DataSource) {}

  async getCommerceOverview(
    query: DashboardQueryDto,
  ): Promise<DashboardOverviewResponseDto> {
    const range = this.resolveOverviewRange(query);
    const platform = this.normalizePlatform(query.platform);
    const dateWhere = this.buildDateWhere(range.startDate, range.endDate);
    const summaryWhere = this.buildMetricWhere(dateWhere, platform, true);
    const platformWhere = this.buildMetricWhere(dateWhere, platform, false);

    const [summaryRows, trendRows, platformRows] = await Promise.all([
      this.dataSource.query<SummaryRow[]>(
        `
          SELECT
            COALESCE(SUM(order_count), 0) AS orders,
            COALESCE(SUM(revenue), 0) AS revenue,
            COALESCE(SUM(refund_amount), 0) AS refund_amount,
            COALESCE(SUM(product_cost), 0) AS product_cost,
            COALESCE(SUM(shipping_cost), 0) AS shipping_cost,
            COALESCE(SUM(allocated_ad_cost), 0) AS allocated_ad_cost,
            COALESCE(SUM(recorded_ad_spend), 0) AS recorded_ad_spend,
            COALESCE(SUM(gross_profit), 0) AS gross_profit,
            COALESCE(SUM(net_profit), 0) AS net_profit,
            COALESCE(SUM(refunded_orders), 0) AS refunded_orders,
            COALESCE(SUM(processing_orders), 0) AS processing_orders,
            COALESCE(SUM(fulfilled_orders), 0) AS fulfilled_orders,
            COALESCE(SUM(issue_orders), 0) AS issue_orders,
            COALESCE(SUM(qc_pending_orders), 0) AS qc_pending_orders,
            COALESCE(SUM(qc_failed_orders), 0) AS qc_failed_orders,
            MAX(last_calculated_at) AS last_calculated_at
          FROM dashboard_daily_metrics
          ${summaryWhere.sql}
        `,
        summaryWhere.params,
      ),
      this.dataSource.query<TrendRow[]>(
        `
          SELECT
            metric_date::text AS date,
            COALESCE(SUM(order_count), 0) AS orders,
            COALESCE(SUM(revenue), 0) AS revenue,
            COALESCE(SUM(refund_amount), 0) AS refund_amount,
            COALESCE(SUM(recorded_ad_spend), 0) AS recorded_ad_spend,
            COALESCE(SUM(gross_profit), 0) AS gross_profit,
            COALESCE(SUM(net_profit), 0) AS net_profit
          FROM dashboard_daily_metrics
          ${summaryWhere.sql}
          GROUP BY metric_date
          ORDER BY metric_date ASC
        `,
        summaryWhere.params,
      ),
      this.dataSource.query<PlatformRow[]>(
        `
          SELECT
            platform_key,
            MAX(platform_name) AS platform_name,
            COALESCE(SUM(order_count), 0) AS orders,
            COALESCE(SUM(revenue), 0) AS revenue,
            COALESCE(SUM(refunded_orders), 0) AS refunded_orders,
            COALESCE(SUM(recorded_ad_spend), 0) AS recorded_ad_spend,
            COALESCE(SUM(gross_profit), 0) AS gross_profit,
            COALESCE(SUM(net_profit), 0) AS net_profit
          FROM dashboard_daily_metrics
          ${platformWhere.sql}
          GROUP BY platform_key
          ORDER BY revenue DESC, orders DESC, platform_key ASC
        `,
        platformWhere.params,
      ),
    ]);

    const summary = this.toSummary(summaryRows[0]);
    return {
      filters: {
        startDate: range.startDate,
        endDate: range.endDate,
        platform,
      },
      summary,
      trend: trendRows.map((row) => this.toTrend(row)),
      platformBreakdown: platformRows.map((row) => this.toPlatform(row)),
      generatedAt: new Date(),
    };
  }

  async refreshRecentDashboardMetrics(days = 30): Promise<DashboardRefreshResponseDto> {
    const endDate = this.todayString();
    const startDate = this.addDays(endDate, -(days - 1));
    return this.refreshDashboardMetrics({ startDate, endDate });
  }

  async refreshDashboardMetrics(
    body: DashboardRefreshDto,
  ): Promise<DashboardRefreshResponseDto> {
    const range = this.resolveRefreshRange(body);
    const rows = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `
          DELETE FROM dashboard_daily_metrics
          WHERE metric_date BETWEEN $1::date AND $2::date
        `,
        [range.startDate, range.endDate, this.defaultTimeZone],
      );

      return manager.query<{ id: number }[]>(
        `
          WITH item_metrics AS (
            SELECT
              oi.order_id,
              SUM(COALESCE(pi.revenue, oi.price * oi.quantity, 0)) AS item_revenue,
              SUM(COALESCE(pi.product_cost, 0)) AS product_cost,
              SUM(COALESCE(pi.shipping_cost, 0)) AS shipping_cost,
              SUM(COALESCE(pi.ad_cost, 0)) AS allocated_ad_cost,
              SUM(COALESCE(pi.payment_fee, 0)) AS payment_fee,
              SUM(COALESCE(pi.app_fee, 0)) AS app_fee
            FROM order_items oi
            LEFT JOIN pnl_items pi
              ON pi.order_item_id = oi.id
              AND COALESCE(pi.is_deleted, false) = false
            WHERE COALESCE(oi.is_deleted, false) = false
            GROUP BY oi.order_id
          ),
          order_rows AS (
            SELECT
              o.id,
              (
                CASE
                  WHEN o.raw_shopify ? 'created_at'
                    AND NULLIF(o.raw_shopify ->> 'created_at', '') IS NOT NULL
                  THEN ((o.raw_shopify ->> 'created_at')::timestamptz AT TIME ZONE $3)::date
                  ELSE o.order_date::date
                END
              ) AS metric_date,
              CASE
                WHEN o.shopify_order_id IS NOT NULL THEN 'shopify'
                WHEN o.teeinblue_order_id IS NOT NULL THEN 'teeinblue'
                ELSE COALESCE(
                  NULLIF(
                    lower(regexp_replace(COALESCE(NULLIF(o.platform_code, ''), p.platform_name, 'manual'), '[^a-z0-9]+', '_', 'g')),
                    ''
                  ),
                  'manual'
                )
              END AS platform_key,
              CASE
                WHEN o.shopify_order_id IS NOT NULL THEN 'Shopify'
                WHEN o.teeinblue_order_id IS NOT NULL THEN 'Teeinblue'
                ELSE COALESCE(p.platform_name, initcap(replace(COALESCE(NULLIF(o.platform_code, ''), 'manual'), '_', ' ')))
              END AS platform_name,
              COALESCE(NULLIF(o.total_revenue, 0), NULLIF(o.total_price, 0), im.item_revenue, 0) AS revenue,
              COALESCE(o.refund_total, 0) AS refund_amount,
              COALESCE(im.product_cost, 0) AS product_cost,
              COALESCE(im.shipping_cost, 0) AS shipping_cost,
              COALESCE(im.allocated_ad_cost, 0) AS allocated_ad_cost,
              COALESCE(im.payment_fee, 0) AS payment_fee,
              COALESCE(im.app_fee, 0) AS app_fee,
              CASE WHEN COALESCE(o.refund_total, 0) > 0 THEN 1 ELSE 0 END AS refunded_orders,
              CASE WHEN lower(COALESCE(o.status, '')) = 'processing' THEN 1 ELSE 0 END AS processing_orders,
              CASE
                WHEN lower(COALESCE(o.status, '')) = 'fulfilled'
                  OR lower(COALESCE(o.fulfillment_status, '')) = 'fulfilled'
                THEN 1 ELSE 0
              END AS fulfilled_orders,
              CASE WHEN lower(COALESCE(o.status, '')) = 'issue' THEN 1 ELSE 0 END AS issue_orders,
              CASE WHEN o.teeinblue_order_id IS NULL THEN 1 ELSE 0 END AS qc_pending_orders,
              0 AS qc_failed_orders
            FROM orders o
            LEFT JOIN platforms p ON p.id = o.platform_id
            LEFT JOIN item_metrics im ON im.order_id = o.id
            WHERE COALESCE(o.is_deleted, false) = false
              AND (
                CASE
                  WHEN o.raw_shopify ? 'created_at'
                    AND NULLIF(o.raw_shopify ->> 'created_at', '') IS NOT NULL
                  THEN ((o.raw_shopify ->> 'created_at')::timestamptz AT TIME ZONE $3)::date
                  ELSE o.order_date::date
                END
              ) BETWEEN $1::date AND $2::date
          ),
          order_agg AS (
            SELECT
              metric_date,
              platform_key,
              MAX(platform_name) AS platform_name,
              COUNT(*)::int AS order_count,
              SUM(revenue) AS revenue,
              SUM(refund_amount) AS refund_amount,
              SUM(product_cost) AS product_cost,
              SUM(shipping_cost) AS shipping_cost,
              SUM(allocated_ad_cost) AS allocated_ad_cost,
              SUM(payment_fee) AS payment_fee,
              SUM(app_fee) AS app_fee,
              SUM(revenue - refund_amount - product_cost - shipping_cost - payment_fee - app_fee) AS gross_profit,
              SUM(revenue - refund_amount - product_cost - shipping_cost - allocated_ad_cost - payment_fee - app_fee) AS net_profit,
              SUM(refunded_orders)::int AS refunded_orders,
              SUM(processing_orders)::int AS processing_orders,
              SUM(fulfilled_orders)::int AS fulfilled_orders,
              SUM(issue_orders)::int AS issue_orders,
              SUM(qc_pending_orders)::int AS qc_pending_orders,
              SUM(qc_failed_orders)::int AS qc_failed_orders
            FROM order_rows
            GROUP BY metric_date, platform_key
          ),
          ad_spend_agg AS (
            SELECT
              spend_date::date AS metric_date,
              CASE
                WHEN platform IS NULL OR trim(platform) = '' THEN 'all'
                WHEN lower(platform) IN ('all', 'all platform', 'all platforms') THEN 'all'
                WHEN lower(platform) LIKE '%shopify%' THEN 'shopify'
                WHEN lower(platform) LIKE '%amazon%' THEN 'amazon'
                WHEN lower(platform) LIKE '%etsy%' THEN 'etsy'
                WHEN lower(platform) LIKE '%tiktok%' THEN 'tiktok'
                WHEN lower(platform) LIKE '%walmart%' THEN 'walmart'
                ELSE lower(regexp_replace(platform, '[^a-z0-9]+', '_', 'g'))
              END AS platform_key,
              CASE
                WHEN platform IS NULL OR trim(platform) = '' THEN 'All Platforms'
                WHEN lower(platform) IN ('all', 'all platform', 'all platforms') THEN 'All Platforms'
                ELSE initcap(trim(platform))
              END AS platform_name,
              SUM(COALESCE(amount, 0)) AS recorded_ad_spend
            FROM ad_spends
            WHERE COALESCE(is_deleted, false) = false
              AND deleted_at IS NULL
              AND spend_date BETWEEN $1::date AND $2::date
            GROUP BY metric_date, platform_key, platform_name
          ),
          metric_keys AS (
            SELECT metric_date, platform_key, MAX(platform_name) AS platform_name
            FROM (
              SELECT metric_date, platform_key, platform_name FROM order_agg
              UNION ALL
              SELECT metric_date, platform_key, platform_name FROM ad_spend_agg
            ) keys
            GROUP BY metric_date, platform_key
          )
          INSERT INTO dashboard_daily_metrics (
            metric_date,
            platform_key,
            platform_name,
            order_count,
            revenue,
            refund_amount,
            product_cost,
            shipping_cost,
            allocated_ad_cost,
            recorded_ad_spend,
            payment_fee,
            app_fee,
            gross_profit,
            net_profit,
            refunded_orders,
            processing_orders,
            fulfilled_orders,
            issue_orders,
            qc_pending_orders,
            qc_failed_orders,
            last_calculated_at
          )
          SELECT
            k.metric_date,
            k.platform_key,
            k.platform_name,
            COALESCE(o.order_count, 0),
            COALESCE(o.revenue, 0),
            COALESCE(o.refund_amount, 0),
            COALESCE(o.product_cost, 0),
            COALESCE(o.shipping_cost, 0),
            COALESCE(o.allocated_ad_cost, 0),
            COALESCE(a.recorded_ad_spend, 0),
            COALESCE(o.payment_fee, 0),
            COALESCE(o.app_fee, 0),
            COALESCE(o.gross_profit, 0),
            COALESCE(o.net_profit, 0),
            COALESCE(o.refunded_orders, 0),
            COALESCE(o.processing_orders, 0),
            COALESCE(o.fulfilled_orders, 0),
            COALESCE(o.issue_orders, 0),
            COALESCE(o.qc_pending_orders, 0),
            COALESCE(o.qc_failed_orders, 0),
            now()
          FROM metric_keys k
          LEFT JOIN order_agg o
            ON o.metric_date = k.metric_date
            AND o.platform_key = k.platform_key
          LEFT JOIN ad_spend_agg a
            ON a.metric_date = k.metric_date
            AND a.platform_key = k.platform_key
          RETURNING id
        `,
        [range.startDate, range.endDate],
      );
    });

    return {
      startDate: range.startDate,
      endDate: range.endDate,
      refreshedRows: rows.length,
      refreshedAt: new Date(),
    };
  }

  private resolveOverviewRange(query: DashboardQueryDto): {
    startDate?: string;
    endDate?: string;
  } {
    const timeRange = query.timeRange ?? "today";
    if (timeRange === "custom") {
      if (!query.startDate || !query.endDate) {
        throw new BadRequestException(
          "startDate and endDate are required for custom dashboard range",
        );
      }
      return this.assertOrderedRange(query.startDate, query.endDate);
    }
    if (timeRange === "all") return {};

    const today = this.todayString();
    switch (timeRange) {
      case "today":
        return { startDate: today, endDate: today };
      case "yesterday": {
        const yesterday = this.addDays(today, -1);
        return { startDate: yesterday, endDate: yesterday };
      }
      case "week":
        return { startDate: this.startOfWeek(today), endDate: today };
      case "month":
        return { startDate: this.startOfMonth(today), endDate: today };
      default:
        return { startDate: today, endDate: today };
    }
  }

  private resolveRefreshRange(body: DashboardRefreshDto): {
    startDate: string;
    endDate: string;
  } {
    if (body.startDate || body.endDate) {
      if (!body.startDate || !body.endDate) {
        throw new BadRequestException(
          "startDate and endDate are required when refreshing a custom range",
        );
      }
      return this.assertOrderedRange(body.startDate, body.endDate);
    }

    const days = body.days ?? 30;
    const endDate = this.todayString();
    return {
      startDate: this.addDays(endDate, -(days - 1)),
      endDate,
    };
  }

  private assertOrderedRange(startDate: string, endDate: string): {
    startDate: string;
    endDate: string;
  } {
    if (startDate > endDate) {
      throw new BadRequestException("startDate must be before endDate");
    }
    return { startDate, endDate };
  }

  private buildDateWhere(startDate?: string, endDate?: string): {
    sql: string[];
    params: unknown[];
  } {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (startDate) {
      params.push(startDate);
      clauses.push(`metric_date >= $${params.length}::date`);
    }
    if (endDate) {
      params.push(endDate);
      clauses.push(`metric_date <= $${params.length}::date`);
    }
    return { sql: clauses, params };
  }

  private buildMetricWhere(
    dateWhere: { sql: string[]; params: unknown[] },
    platform: string,
    includeAllPlatformAdSpend: boolean,
  ): { sql: string; params: unknown[] } {
    const clauses = [...dateWhere.sql];
    const params = [...dateWhere.params];
    if (platform !== "all") {
      params.push(platform);
      clauses.push(
        includeAllPlatformAdSpend
          ? `(platform_key = $${params.length} OR platform_key = 'all')`
          : `platform_key = $${params.length}`,
      );
    } else if (!includeAllPlatformAdSpend) {
      clauses.push("platform_key != 'all'");
    }

    return {
      sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
      params,
    };
  }

  private normalizePlatform(value?: string): string {
    const normalized = value?.trim().toLowerCase() || "all";
    if (["all", "all platform", "all platforms"].includes(normalized)) {
      return "all";
    }
    if (normalized.includes("shopify")) return "shopify";
    if (normalized.includes("amazon")) return "amazon";
    if (normalized.includes("etsy")) return "etsy";
    if (normalized.includes("tiktok")) return "tiktok";
    if (normalized.includes("walmart")) return "walmart";
    return normalized.replace(/[^a-z0-9]+/g, "_");
  }

  private toSummary(row?: SummaryRow): DashboardSummaryDto {
    const orders = this.toNumber(row?.orders);
    const revenue = this.toNumber(row?.revenue);
    const refundAmount = this.toNumber(row?.refund_amount);
    const productCost = this.toNumber(row?.product_cost);
    const shippingCost = this.toNumber(row?.shipping_cost);
    const allocatedAdCost = this.toNumber(row?.allocated_ad_cost);
    const recordedAdSpend = this.toNumber(row?.recorded_ad_spend);
    const grossProfit = this.toNumber(row?.gross_profit);
    const netProfit = this.toNumber(row?.net_profit);
    const refundedOrders = this.toNumber(row?.refunded_orders);
    const costBasis = productCost + shippingCost + recordedAdSpend;

    return {
      orders,
      revenue,
      refundAmount,
      productCost,
      shippingCost,
      allocatedAdCost,
      recordedAdSpend,
      grossProfit,
      netProfit,
      refundedOrders,
      processingOrders: this.toNumber(row?.processing_orders),
      fulfilledOrders: this.toNumber(row?.fulfilled_orders),
      issueOrders: this.toNumber(row?.issue_orders),
      qcPendingOrders: this.toNumber(row?.qc_pending_orders),
      qcFailedOrders: this.toNumber(row?.qc_failed_orders),
      refundRate: orders > 0 ? this.round((refundedOrders / orders) * 100) : 0,
      acos: revenue > 0 ? this.round((recordedAdSpend / revenue) * 100) : null,
      roi: costBasis > 0 ? this.round((netProfit / costBasis) * 100) : null,
      lastCalculatedAt: row?.last_calculated_at
        ? new Date(row.last_calculated_at)
        : undefined,
    };
  }

  private toTrend(row: TrendRow): DashboardTrendPointDto {
    return {
      date: row.date,
      label: this.formatShortDate(row.date),
      orders: this.toNumber(row.orders),
      revenue: this.toNumber(row.revenue),
      refundAmount: this.toNumber(row.refund_amount),
      recordedAdSpend: this.toNumber(row.recorded_ad_spend),
      grossProfit: this.toNumber(row.gross_profit),
      netProfit: this.toNumber(row.net_profit),
    };
  }

  private toPlatform(row: PlatformRow): DashboardPlatformBreakdownDto {
    const orders = this.toNumber(row.orders);
    const refundedOrders = this.toNumber(row.refunded_orders);
    return {
      platformKey: row.platform_key,
      platformName: row.platform_name,
      orders,
      revenue: this.toNumber(row.revenue),
      grossProfit: this.toNumber(row.gross_profit),
      netProfit: this.toNumber(row.net_profit),
      recordedAdSpend: this.toNumber(row.recorded_ad_spend),
      refundRate: orders > 0 ? this.round((refundedOrders / orders) * 100) : 0,
    };
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined || value === "") return 0;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? this.round(numeric) : 0;
  }

  private round(value: number): number {
    return Number(value.toFixed(2));
  }

  private todayString(): string {
    return this.dateStringInTimeZone(new Date());
  }

  private dateStringInTimeZone(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: this.defaultTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }

  private addDays(dateString: string, days: number): string {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  private startOfWeek(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - mondayOffset);
    return date.toISOString().slice(0, 10);
  }

  private startOfMonth(dateString: string): string {
    return `${dateString.slice(0, 8)}01`;
  }

  private formatShortDate(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
    }).format(date);
  }
}
