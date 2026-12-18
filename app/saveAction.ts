let action: (() => void) | undefined;

/**
 * A form's Save, reachable from the native header's action item, which lives outside the page's own React tree.
 * The cleanup leaves a newer form alone: after an edit, the new version registers before the old one goes.
 */
export function setSaveAction(next: () => void) {
  action = next;
  return () => {
    if (action === next) action = undefined;
  };
}

export function runSaveAction() {
  action?.();
}
