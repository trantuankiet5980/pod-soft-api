import { SetMetadata } from "@nestjs/common";
import {
  SystemSite,
  AdminModule,
  StaffModule,
  SystemFeature,
  SystemAction,
} from "../../modules/authorization/entities/permission.entity";

export interface RequiredPermission {
  site: SystemSite;
  module: AdminModule | StaffModule | number;
  feature?: SystemFeature; // defaults to SystemFeature.DEFAULT
  action: SystemAction;    // The single action (VIEW, CREATE, etc.) to check
}

export const PERMISSIONS_KEY = "permissions";
export const RequirePermissions = (...permissions: RequiredPermission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
