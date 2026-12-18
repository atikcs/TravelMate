import {
  addTransitionType,
  startTransition,
  useCallback,
  ViewTransition,
  type AnchorHTMLAttributes,
  type MouseEvent,
} from 'react';
import {
  useHref,
  useLocation,
  useNavigate,
  useResolvedPath,
  type NavigateOptions,
  type To,
} from 'react-router-dom';
import { cx } from '../../lib/cx';

export type NavDirection = 'forward' | 'back';

export interface AppNavigateOptions {
  replace?: boolean;
  /** Drives the view-transition type: 'nav-forward' (default) or 'nav-back'. */
  direction?: NavDirection;
  state?: unknown;
}

type AppNavigate = (to: To | number, options?: AppNavigateOptions) => void;

/**
 * Programmatic navigation that participates in React 19.3 view transitions.
 * Returns a stable function; pass -1 with `{ direction: 'back' }` for back.
 */
export function useAppNavigate(): AppNavigate {
  const navigate = useNavigate();

  return useCallback<AppNavigate>(
    (to, options) => {
      const direction = options?.direction ?? 'forward';
      const navOptions: NavigateOptions = {
        replace: options?.replace,
        state: options?.state,
      };

      startTransition(() => {
        addTransitionType(direction === 'back' ? 'nav-back' : 'nav-forward');
        if (typeof to === 'number') navigate(to);
        else navigate(to, navOptions);
      });
    },
    [navigate],
  );
}

export interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: To;
  replace?: boolean;
  state?: unknown;
  direction?: NavDirection;
  /** Extra class applied while the link matches the current pathname. */
  activeClassName?: string;
  /** Match the pathname exactly instead of also matching child routes. */
  end?: boolean;
}

/**
 * Internal link for the app. Renders a real anchor with an href (middle-click
 * and "open in new tab" keep working) and navigates inside a transition with
 * a transition type so page view transitions fire.
 */
export function AppLink({
  to,
  replace = false,
  state,
  direction = 'forward',
  activeClassName,
  end = false,
  className,
  children,
  onClick,
  target,
  download,
  'aria-current': ariaCurrent,
  ...rest
}: AppLinkProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const href = useHref(to);
  const resolved = useResolvedPath(to);
  const pathname = resolved.pathname;

  const isActive = end || pathname === '/'
    ? location.pathname === pathname
    : location.pathname === pathname || location.pathname.startsWith(`${pathname.replace(/\/$/, '')}/`);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    if (target && target !== '_self') return;
    if (download !== undefined) return;

    event.preventDefault();
    startTransition(() => {
      addTransitionType(direction === 'back' ? 'nav-back' : 'nav-forward');
      navigate(to, { replace, state });
    });
  };

  return (
    <ViewTransition>
      <a
        {...rest}
        href={href}
        target={target}
        download={download}
        className={cx(className, isActive && activeClassName)}
        aria-current={ariaCurrent ?? (isActive ? 'page' : undefined)}
        onClick={handleClick}
      >
        {children}
      </a>
    </ViewTransition>
  );
}
