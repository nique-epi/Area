export { AuthModule } from '@/auth/auth.module.ts';
export { AuthDocsService } from '@/auth/services/auth-docs.service.ts';
export { mergeAuthDocument } from '@/auth/services/helpers/auth-docs.helper.ts';
export {
  CLIENT_IP_HEADER,
  SIGN_IN_RATE_LIMIT,
} from '@/auth/constants/auth.constants.ts';
export type { Auth } from '@/auth/services/helpers/auth.helper.ts';
