import type { NextFunction, Request, Response } from 'express';
import { CLIENT_IP_HEADER } from '@/auth/constants/auth.constants.ts';

// Better Auth reads the client IP from a request header only. The API faces
// its clients directly, so the header is written from the socket address and
// whatever the client sent under that name is replaced.
export function forwardClientIp(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (req.ip) req.headers[CLIENT_IP_HEADER] = req.ip;
  else delete req.headers[CLIENT_IP_HEADER];
  next();
}
