export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000';
  // Strip trailing slash if present
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

export function getCallbackUrl(platform: string): string {
  return `${getAppUrl()}/api/oauth/${platform}/callback`;
}
