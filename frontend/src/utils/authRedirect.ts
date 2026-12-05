import type { User } from '../types/user';

export interface RedirectFromLocation {
  pathname?: string;
  search?: string;
}

const CUSTOMER_DEFAULT_PATH = '/account/dashboard';
const ADMIN_DEFAULT_PATH = '/admin';

function sanitizePathname(rawPath: unknown): string | null {
  if (typeof rawPath !== 'string' || !rawPath.startsWith('/')) {
    return null;
  }
  // Prevent protocol-relative or backslash open redirects (e.g. //evil.com or /\evil.com)
  if (rawPath.startsWith('//') || rawPath.startsWith('/\\')) {
    return null;
  }
  return rawPath;
}

/**
 * Resolves the post-authentication destination for a user.
 * Admins land on `/admin` by default (including when redirected to `/login`
 * from the unauthenticated Profile link `/account/dashboard`), while
 * non-default deep links like `/admin/orders` or `/checkout` are preserved.
 */
export function resolvePostAuthRedirect(
  user: Pick<User, 'role'> | null | undefined,
  from?: RedirectFromLocation | string | null
): string {
  const rawPathname = typeof from === 'string' ? from : from?.pathname;
  const rawSearch = typeof from === 'string' ? '' : from?.search;
  const safePath = sanitizePathname(rawPathname);
  const safeSearch =
    typeof rawSearch === 'string' && rawSearch.startsWith('?') ? rawSearch : '';

  const normalizedPath = safePath ? safePath.replace(/\/+$/, '') || '/' : null;
  const isAdmin = user?.role === 'ADMIN';

  if (isAdmin) {
    if (
      !safePath ||
      normalizedPath === '/account' ||
      normalizedPath === CUSTOMER_DEFAULT_PATH
    ) {
      return ADMIN_DEFAULT_PATH;
    }
    return `${safePath}${safeSearch}`;
  }

  if (
    !safePath ||
    normalizedPath === ADMIN_DEFAULT_PATH ||
    normalizedPath?.startsWith(`${ADMIN_DEFAULT_PATH}/`)
  ) {
    return CUSTOMER_DEFAULT_PATH;
  }

  return `${safePath}${safeSearch}`;
}
