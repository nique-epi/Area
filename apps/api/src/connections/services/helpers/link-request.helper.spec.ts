import { OAUTH_SERVICES } from '@/connections/constants/connections.constants.ts';
import { resolveLinkRequest } from '@/connections/services/helpers/link-request.helper.ts';

describe('resolveLinkRequest', () => {
  it('returns the settings of a service plugged in through its provider', () => {
    expect(resolveLinkRequest('github', 'github')).toBe(OAUTH_SERVICES.github);
  });

  it('refuses a service asked through another provider', () => {
    expect(resolveLinkRequest('github', 'discord')).toBeNull();
  });

  it.each(['toString', '__proto__', 'constructor'])(
    'refuses the inherited key %s',
    (serviceId) => {
      expect(resolveLinkRequest(serviceId, 'github')).toBeNull();
    },
  );

  it.each([undefined, null, 42, {}])(
    'refuses a service id that is not a string (%s)',
    (serviceId) => {
      expect(resolveLinkRequest(serviceId, 'github')).toBeNull();
    },
  );
});
