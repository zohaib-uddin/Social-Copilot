import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Protect all sub-routes under dashboard and general APIs
const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/api(.*)'
]);

// Webhooks must bypass general auth for public verification
const isWebhookRoute = createRouteMatcher([
  '/api/webhook(.*)'
]);

export default clerkMiddleware(async (auth, req) => {
  if (isWebhookRoute(req)) {
    return; // skips authentication checks for webhook receivers
  }

  if (isProtectedRoute(req)) {
    await auth.protect(); // secures general routes, redirecting unauthenticated traffic to Clerk sign-in
  }
});

export const config = {
  matcher: [
    // Bypasses Next.js packaging pipelines and files, maintaining focus on matching dynamic routes
    '/((?!_next|[^?]*\\.[^?]*$).*)',
    // Ensures middleware activates on API and TRPC structures
    '/(api|trpc)(.*)',
  ],
};
