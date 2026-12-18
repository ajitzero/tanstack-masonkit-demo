import type { ReactNode } from 'react';
import { isNative } from '../platform';
import { useDarkStyle, useResolvedDark } from '../theme';

/**
 * A route's scrolling content. In a browser it scrolls under the fixed top bar; on phones it's the platform's
 * own scroll view, so the content runs under the translucent tab bar and the system insets it.
 */
export function Screen({ children }: { children: ReactNode }) {
  // True black: the page itself goes to #000, which is what an AMOLED screen saves power on. Both hooks are
  // called unconditionally: a short-circuited one would change the hook count between renders.
  const dark = useResolvedDark();
  const black = useDarkStyle() === 'black';
  // Set on the view rather than by a rule, so no stylesheet's dark background can win over it.
  const paint = dark && black ? '#000000' : undefined;
  const body = <div className="screen-body">{children}</div>;
  return isNative ? (
    <scrollview className="screen" backgroundColor={paint} iosContentInsetAdjustmentBehavior="automatic">
      {body}
    </scrollview>
  ) : (
    <div className="screen" style={paint ? { backgroundColor: paint } : undefined}>
      {body}
    </div>
  );
}
