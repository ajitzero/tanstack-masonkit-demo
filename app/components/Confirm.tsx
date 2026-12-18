import { useState } from 'react';
import { confirmAction } from '../dialogs';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  /** Destructive actions wear the danger color on their button. */
  danger?: boolean;
  onConfirm: () => void;
}

/**
 * Asks before an action that shouldn't happen on a stray tap. A phone answers with the platform's own dialog
 * (registered through app/dialogs.ts); a browser has none, so it gets the overlay below.
 */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const confirm = (next: ConfirmRequest) => {
    if (confirmAction(next.title, next.message, next.confirmLabel, next.onConfirm)) return;
    setRequest(next);
  };
  const overlay = request ? (
    <div className="menu-backdrop" onClick={() => setRequest(null)}>
      <div className="menu" onClick={(event) => event.stopPropagation?.()}>
        <p className="menu-title">{request.title}</p>
        <p className="confirm-message">{request.message}</p>
        <div className="form-actions">
          <div className="button button-quiet" onClick={() => setRequest(null)}>
            <span className="button-text">Cancel</span>
          </div>
          <div
            className={request.danger ? 'button button-danger' : 'button'}
            onClick={() => {
              const run = request.onConfirm;
              setRequest(null);
              run();
            }}
          >
            <span className="button-text">{request.confirmLabel}</span>
          </div>
        </div>
      </div>
    </div>
  ) : null;
  return { confirm, overlay };
}
