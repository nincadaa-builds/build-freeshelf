import { clerkMiddleware } from '@clerk/nextjs/server'

// Let all routes pass through — individual routes handle their own auth checks.
// This avoids Clerk middleware returning 401 before route handlers run,
// which causes the wishlist fetch loop in development.
export default clerkMiddleware()

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
