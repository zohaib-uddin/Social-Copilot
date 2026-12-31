export function getAppUrl(): string {
  const url = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000').trim();
  // Strip any trailing slashes so callback URLs never contain double slashes
  return url.replace(/\/+$/, '');
}

export function getCallbackUrl(platform: string): string {
  return `${getAppUrl()}/api/oauth/${platform}/callback`;
}
