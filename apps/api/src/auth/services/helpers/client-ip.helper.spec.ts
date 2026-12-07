import type { NextFunction, Request, Response } from 'express';
import { CLIENT_IP_HEADER } from '@/auth/constants/auth.constants.ts';
import { forwardClientIp } from '@/auth/services/helpers/client-ip.helper.ts';

function run(ip: string | undefined, headers: Record<string, string> = {}) {
  const req = { ip, headers } as unknown as Request;
  let called = false;
  const next: NextFunction = () => {
    called = true;
  };
  forwardClientIp(req, {} as Response, next);
  return { headers: req.headers, called };
}

describe('forwardClientIp', () => {
  it('writes the socket address into the client IP header', () => {
    const { headers, called } = run('198.51.100.4');
    expect(headers[CLIENT_IP_HEADER]).toBe('198.51.100.4');
    expect(called).toBe(true);
  });

  it('replaces a value the client sent under that header', () => {
    const { headers } = run('198.51.100.4', {
      [CLIENT_IP_HEADER]: '203.0.113.7',
    });
    expect(headers[CLIENT_IP_HEADER]).toBe('198.51.100.4');
  });

  it('removes the header when the socket address is unknown', () => {
    const { headers, called } = run(undefined, {
      [CLIENT_IP_HEADER]: '203.0.113.7',
    });
    expect(headers[CLIENT_IP_HEADER]).toBeUndefined();
    expect(called).toBe(true);
  });
});
