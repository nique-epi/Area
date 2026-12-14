export { AuthModule } from '@/auth/auth.module.ts';
export { AuthDocsService } from '@/auth/services/auth-docs.service.ts';
export { mergeAuthDocument } from '@/auth/services/helpers/auth-docs.helper.ts';
export {
  CLIENT_IP_HEADER,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_SECURITY,
  SIGN_IN_RATE_LIMIT,
} from '@/auth/constants/auth.constants.ts';
export { webClientOrigins } from '@/auth/services/helpers/web-client-origins.helper.ts';
export type { Auth } from '@/auth/services/helpers/auth.helper.ts';
