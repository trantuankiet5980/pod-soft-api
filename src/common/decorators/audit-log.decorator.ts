import { SetMetadata } from '@nestjs/common';

export const AUDIT_LOG_KEY = 'audit_log';

export interface AuditLogMetadata {
  module: string;
  feature: string;
  action: string;
}

export const AuditLog = (module: string, feature: string, action: string) =>
  SetMetadata(AUDIT_LOG_KEY, { module, feature, action } as AuditLogMetadata);
