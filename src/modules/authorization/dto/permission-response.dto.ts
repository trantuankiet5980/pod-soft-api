import { ApiProperty } from "@nestjs/swagger";
import { Exclude, Expose } from "class-transformer";
import { SystemSite, SystemFeature, SystemAction } from "../entities/permission.entity";

@Exclude()
export class PermissionResponseDto {
  @Expose()
  @ApiProperty({ example: 1, oneOf: [{ type: "number" }, { type: "string" }] })
  id: number | string;

  @Expose()
  @ApiProperty({ enum: SystemSite, example: SystemSite.ADMIN })
  site: SystemSite;

  @Expose()
  @ApiProperty({ example: 2, oneOf: [{ type: "number" }, { type: "string" }] })
  module: number | string;

  @Expose()
  @ApiProperty({ enum: SystemFeature, example: SystemFeature.DEFAULT, oneOf: [{ type: "number" }, { type: "string" }] })
  feature: SystemFeature | string;

  @Expose()
  @ApiProperty({ enum: SystemAction, example: SystemAction.VIEW })
  action: SystemAction;

  @Expose()
  @ApiProperty({ example: "View Admin Dashboard" })
  description: string;
}
