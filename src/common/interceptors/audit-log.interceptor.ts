import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AUDIT_LOG_KEY, AuditLogMetadata } from '../decorators/audit-log.decorator';
import { SystemLogsService } from '../../modules/system-logs/system-logs.service';
import { RequestUser } from '../types/request-user.interface';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private systemLogsService: SystemLogsService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditLogMeta = this.reflector.get<AuditLogMetadata>(
      AUDIT_LOG_KEY,
      context.getHandler(),
    );

    if (!auditLogMeta) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user: RequestUser = request.user;

    return next.handle().pipe(
      tap(() => {
        if (user && user.id) {
          let action = request['auditLogAction'] || auditLogMeta.action;
          
          const regex = /{([^}]+)}/g;
          action = action.replace(regex, (match: string, key: string) => {
            if (request.params && request.params[key] !== undefined) {
              return request.params[key];
            }
            if (request.body && request.body[key] !== undefined) {
              return request.body[key];
            }
            return match; // return original if not found
          });

          this.systemLogsService.createLog(
            user.id,
            auditLogMeta.module,
            auditLogMeta.feature,
            action,
          ).catch(err => {
             new Logger(AuditLogInterceptor.name).error('Failed to write audit log', err);
          });
        }
      }),
    );
  }
}
