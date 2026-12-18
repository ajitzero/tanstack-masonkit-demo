import { Link, useNavigate, useRouter, type LinkOptions, type RegisteredRouter } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { openInTab } from '../native/links';
import { isNative } from '../platform';

type AppLinkProps<TTo extends string | undefined> = LinkOptions<RegisteredRouter, string, TTo> & {
  className?: string;
  /** Added while the link's route is the current one (web only: a native stack shows one route at a time). */
  activeClassName?: string;
  children: ReactNode;
};

/**
 * A typed link that lays out like the elements around it on every platform: an <a> in the browser, and on
 * phones a MasonKit <div> that navigates when tapped (switching tabs when the route is another tab's), so it
 * flows inside MasonKit's flex and grid layouts like any other element.
 */
export function AppLink<const TTo extends string | undefined>({ className, activeClassName, children, ...options }: AppLinkProps<TTo>) {
  if (isNative) return <NativeLink options={options as LinkOptions} className={className}>{children}</NativeLink>;
  return (
    <Link {...(options as LinkOptions)} className={className} activeProps={activeClassName ? { className: `${className ?? ''} ${activeClassName}` } : undefined}>
      {children}
    </Link>
  );
}

function NativeLink({ options, className, children }: { options: LinkOptions; className?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const router = useRouter();
  return (
    <div className={className} onClick={() => openInTab(router, options) || navigate(options)}>
      {children}
    </div>
  );
}
