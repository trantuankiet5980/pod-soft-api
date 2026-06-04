import { SetMetadata } from "@nestjs/common";

export const AUTHENTICATED_ONLY_KEY = "authenticatedOnly";

/**
 * Marks an endpoint as intentionally requiring only an authenticated session,
 * without a module-level RBAC permission. Use this for self-service endpoints
 * such as /auth/me or current-user preferences.
 */
export const AuthenticatedOnly = () => SetMetadata(AUTHENTICATED_ONLY_KEY, true);
