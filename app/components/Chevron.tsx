import { useEffect, useRef } from 'react';
import { paintIcon } from '../icons';
import { isNative } from '../platform';
import { useResolvedDark } from '../theme';

/**
 * The mark that says a field opens something. A phone gets a drawn icon, painted on the view's own lifecycle
 * (MasonKit hasn't made its native view on the first render); a browser turns a corner with CSS.
 */
export function Chevron({ direction = 'down' }: { direction?: 'down' | 'right' }) {
  const mark = useRef<any>(null);
  const dark = useResolvedDark();
  const paint = () => {
    paintIcon(mark.current, direction === 'right' ? 'chevron-right' : 'chevron', dark ? '#64748b' : '#94a3b8');
  };
  useEffect(paint, [dark, direction]);
  if (!isNative) return <span className={direction === 'right' ? 'field-chevron field-chevron-right' : 'field-chevron'} />;
  return <view ref={mark} className="field-chevron-icon" onLoaded={paint} onLayoutChange={paint} />;
}
