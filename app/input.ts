/** A text field's value: React's DOM event in a browser, MasonKit's input event on phones. */
export function inputValue(event: unknown): string {
  const e = event as { currentTarget?: { value?: unknown }; target?: { value?: unknown }; value?: unknown; object?: { value?: unknown } };
  const value = e.currentTarget?.value ?? e.target?.value ?? e.value ?? e.object?.value;
  return typeof value === 'string' ? value : '';
}
