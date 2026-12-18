import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Chevron } from './Chevron';
import { isNative } from '../platform';

export interface RowAction {
  label: string;
  danger?: boolean;
  onPress: () => void;
}

type Actions = RowAction | RowAction[];

interface SwipeRowProps {
  children: ReactNode;
  /** The actions a swipe to the right reveals. */
  leading?: Actions;
  /** The actions a swipe to the left reveals. */
  trailing?: Actions;
  /** Selection mode: a checkbox on every row, taps toggle, and swipes stand down. */
  selecting: boolean;
  selected: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  /** A two-finger touch, which starts a selection with this row. */
  onTwoFinger?: () => void;
}

/** How far a finger has to travel before it counts as a swipe rather than a tap or a scroll. */
const SWIPE = 60;
/** How long a finger has to rest before the press counts as a long press. */
const HOLD = 500;
/** A tap this soon after a swipe is the end of that swipe, not a press on the row. */
const AFTER_SWIPE = 400;

const list = (actions?: Actions): RowAction[] => (actions ? (Array.isArray(actions) ? actions : [actions]) : []);

/**
 * A row of a standard list: full width and tappable, with the actions it can take — delete, restore, select —
 * revealed by swiping it sideways or by tapping its chevron. A long press starts a selection, and while one is
 * running the row shows a checkbox instead.
 *
 * On a phone the gestures are NativeScript's own (`onTap`, `onSwipe`, `onLongPress`, `onTouch`), so the list
 * keeps scrolling properly; the chevron is there because a tap is the one gesture every device agrees on.
 */
export function SwipeRow({ children, leading, trailing, selecting, selected, onPress, onLongPress, onTwoFinger }: SwipeRowProps) {
  const [open, setOpen] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const timer = useRef<any>(null);
  const swipedAt = useRef(0);
  const lead = list(leading);
  const trail = list(trailing);

  // Entering selection mode closes whatever a swipe had opened.
  useEffect(() => {
    if (selecting) setOpen(false);
  }, [selecting]);

  const reveal = () => {
    if (selecting) return;
    swipedAt.current = Date.now();
    setOpen(true);
  };

  const hold = () => {
    if (!selecting) onLongPress?.();
  };

  const fingers = (event: { android?: { getPointerCount?: () => number } }) => {
    if (event.android?.getPointerCount?.() >= 2) onTwoFinger?.();
  };

  // The platform can report the tap of a swipe as well, so a press waits a moment and checks for a swipe.
  const tap = () => {
    setTimeout(() => {
      if (Date.now() - swipedAt.current >= AFTER_SWIPE) onPress();
    }, 40);
  };

  // A browser has no gesture events, so it gets the same gestures out of pointer and touch events.
  const web = isNative
    ? {}
    : {
        onPointerDown: (event: any) => {
          if (event.pointerType === 'touch' && event.isPrimary === false) {
            onTwoFinger?.();
            return;
          }
          touch.current = { x: event.clientX, y: event.clientY };
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onLongPress?.(), HOLD);
        },
        onPointerMove: (event: any) => {
          if (touch.current && Math.abs(event.clientX - touch.current.x) > 10) clearTimeout(timer.current);
        },
        onPointerUp: (event: any) => {
          clearTimeout(timer.current);
          const from = touch.current;
          touch.current = null;
          if (!from || selecting) return;
          const dx = event.clientX - from.x;
          const dy = event.clientY - from.y;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) reveal();
        },
        onTouchStart: (event: any) => {
          if (event.touches?.length >= 2) onTwoFinger?.();
        },
      };

  const gestures = isNative
    ? { onTap: tap, onSwipe: reveal, onLongPress: hold, onTouch: fingers }
    : {
        onClick: () => {
          if (Date.now() - swipedAt.current < AFTER_SWIPE) return;
          onPress();
        },
        ...web,
      };

  const button = (item: RowAction, index: number, side: 'lead' | 'trail') => (
    <div
      key={item.label + index}
      className={side === 'lead' ? 'row-action row-action-lead' : item.danger ? 'row-action row-action-trail' : 'row-action row-action-plain'}
      onClick={() => {
        setOpen(false);
        item.onPress();
      }}
    >
      <span className="row-action-text">{item.label}</span>
    </div>
  );

  return (
    <div className={selected ? 'list-row list-row-selected' : 'list-row'}>
      {open && lead.map((item, index) => button(item, index, 'lead'))}
      <div className="row-content" {...gestures}>
        {selecting && (
          <div className={selected ? 'checkbox checkbox-checked' : 'checkbox'}>
            <span className="checkbox-mark">{selected ? '✓' : ''}</span>
          </div>
        )}
        <div className="row-text">{children}</div>
      </div>
      {open && trail.map((item, index) => button(item, index, 'trail'))}
      {/* A tap on the chevron opens the row's actions; a swipe does the same. */}
      {!selecting && !open && (lead.length > 0 || trail.length > 0) && (
        <div className="row-more" onClick={() => setOpen(true)}>
          <Chevron direction="right" />
        </div>
      )}
      {!selecting && open && (
        <div className="row-more" onClick={() => setOpen(false)}>
          <span className="row-more-close">×</span>
        </div>
      )}
    </div>
  );
}
