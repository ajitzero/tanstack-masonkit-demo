export type ChoiceDialog = (
  title: string,
  choices: string[],
  selected: number,
  pick: (index: number) => void,
  anchor?: unknown,
) => void;

export type ConfirmDialog = (title: string, message: string, confirmLabel: string, onConfirm: () => void) => void;

let chooser: ChoiceDialog | undefined;
let confirmer: ConfirmDialog | undefined;

/**
 * The phone's own choice menu, registered by the native entry (app/native/dialog.ts) and opened at the view that
 * asks for it. A browser has none, so a screen that asks for one opens its own. The cleanup leaves a newer
 * handler alone: after an edit, the new version registers before the old one goes.
 */
export function setChoiceDialog(next: ChoiceDialog) {
  chooser = next;
  return () => {
    if (chooser === next) chooser = undefined;
  };
}

/** True when the platform showed the choices itself. */
export function showChoices(title: string, choices: string[], selected: number, pick: (index: number) => void, anchor?: unknown): boolean {
  if (!chooser) return false;
  chooser(title, choices, selected, pick, anchor);
  return true;
}

/** The phone's own confirmation dialog, for the actions that can't be taken back so easily. */
export function setConfirmDialog(next: ConfirmDialog) {
  confirmer = next;
  return () => {
    if (confirmer === next) confirmer = undefined;
  };
}

/** True when the platform asked the user; a browser asks with app/components/Confirm.tsx instead. */
export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void): boolean {
  if (!confirmer) return false;
  confirmer(title, message, confirmLabel, onConfirm);
  return true;
}
