import { ApiProperty } from "@nestjs/swagger";

export class DashboardSummaryDto {
  @ApiProperty()
  orders: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  refundAmount: number;

  @ApiProperty()
  productCost: number;

  @ApiProperty()
  shippingCost: number;

  @ApiProperty()
  allocatedAdCost: number;

  @ApiProperty()
  recordedAdSpend: number;

  @ApiProperty()
  grossProfit: number;

  @ApiProperty()
  netProfit: number;

  @ApiProperty()
  refundedOrders: number;

  @ApiProperty()
  processingOrders: number;

  @ApiProperty()
  fulfilledOrders: number;

  @ApiProperty()
  issueOrders: number;

  @ApiProperty()
  qcPendingOrders: number;

  @ApiProperty()
  qcFailedOrders: number;

  @ApiProperty()
  refundRate: number;

  @ApiProperty()
  acos: number | null;

  @ApiProperty()
  roi: number | null;

  @ApiProperty({ required: false })
  lastCalculatedAt?: Date;
}

export class DashboardTrendPointDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  label: string;

  @ApiProperty()
  orders: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  grossProfit: number;

  @ApiProperty()
  netProfit: number;

  @ApiProperty()
  recordedAdSpend: number;

  @ApiProperty()
  refundAmount: number;
}

export class DashboardPlatformBreakdownDto {
  @ApiProperty()
  platformKey: string;

  @ApiProperty()
  platformName: string;

  @ApiProperty()
  orders: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  grossProfit: number;

  @ApiProperty()
  netProfit: number;

  @ApiProperty()
  recordedAdSpend: number;

  @ApiProperty()
  refundRate: number;
}

export class DashboardOverviewResponseDto {
  @ApiProperty()
  filters: {
    startDate?: string;
    endDate?: string;
    platform: string;
  };

  @ApiProperty({ type: DashboardSummaryDto })
  summary: DashboardSummaryDto;

  @ApiProperty({ type: [DashboardTrendPointDto] })
  trend: DashboardTrendPointDto[];

  @ApiProperty({ type: [DashboardPlatformBreakdownDto] })
  platformBreakdown: DashboardPlatformBreakdownDto[];

  @ApiProperty()
  generatedAt: Date;
}

export class DashboardRefreshResponseDto {
  @ApiProperty()
  startDate: string;

  @ApiProperty()
  endDate: string;

  @ApiProperty()
  refreshedRows: number;

  @ApiProperty()
  refreshedAt: Date;
}
