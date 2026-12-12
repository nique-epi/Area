export function webClientOrigins(): string[] {
  return process.env.WEB_CLIENT_URL ? [process.env.WEB_CLIENT_URL] : [];
}
