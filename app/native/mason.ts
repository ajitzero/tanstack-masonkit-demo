import { makeView, registerElement, scope } from 'dominative';
import { View } from '@triniwiz/nativescript-masonkit';
import { getMasonKitElements } from '@triniwiz/nativescript-masonkit/elements';

const REGISTERED = Symbol.for('tanstack-native.mason-elements');

/** Bump when the element wrappers below change: a new version of the app re-registers, a re-render doesn't. */
const REGISTRATION_VERSION = 4;

/** MasonKit's tags whose native view holds a text field. */
const TEXT_ENTRY_TAGS = ['input', 'textarea'];

/**
 * Makes <div>, <h1>, <p>, <input> and the rest of MasonKit's HTML elements available to React on phones, so
 * the screens written for the browser render as native views laid out by MasonKit's flexbox and grid engine.
 * dominative's registry outlives each version of the app, so the version guards against doing it twice.
 */
export function registerMasonElements() {
  const g = globalThis as { [REGISTERED]?: number };
  if (g[REGISTERED] === REGISTRATION_VERSION) return;
  g[REGISTERED] = REGISTRATION_VERSION;
  // Browser defaults: border-box sizing, no default margins.
  View.preflight = true;
  const registered = scope as unknown as Record<string, unknown>;
  for (const { tag, ctor, isContainer } of getMasonKitElements()) {
    const key = tag.toLowerCase();
    // dominative registers some tags (span, button) as core NativeScript views; MasonKit's take over.
    if (registered[key]) delete registered[key];
    const element = isContainer ? masonContainer(ctor) : makeView(ctor, {});
    registerElement(key, TEXT_ENTRY_TAGS.includes(key) ? defaultKeyboard(element) : element);
  }
}

/**
 * MasonKit's text field asks for TYPE_TEXT_VARIATION_VISIBLE_PASSWORD with TYPE_TEXT_FLAG_NO_SUGGESTIONS, which
 * every IME reads as a password field: Gboard and the rest switch to their private keyboard, without suggestions,
 * clipboard, voice typing or learning. A field that isn't a password gets the phone's own keyboard instead.
 */
function defaultKeyboard(element: unknown) {
  const base = element as new (...args: any[]) => any;
  return class PlainKeyboardElement extends base {
    createNativeView() {
      const native = super.createNativeView();
      useDefaultKeyboard(native);
      return native;
    }

    initNativeView() {
      super.initNativeView();
      useDefaultKeyboard(this.nativeViewProtected);
    }
  };
}

/** MasonKit's Input view holds its EditText, so the field is looked for in the view and in its children. */
function useDefaultKeyboard(view: any) {
  if (!view) return;
  if (view instanceof android.widget.EditText) {
    plainTextKeyboard(view);
    return;
  }
  if (view instanceof android.view.ViewGroup) {
    for (let i = 0; i < view.getChildCount(); i++) useDefaultKeyboard(view.getChildAt(i));
  }
}

/** Turns a password variation into plain text, leaving number, email, phone and real password fields alone. */
function plainTextKeyboard(field: android.widget.EditText) {
  const { InputType } = android.text;
  const type = field.getInputType();
  if ((type & InputType.TYPE_MASK_CLASS) !== InputType.TYPE_CLASS_TEXT) return;
  const variation = type & InputType.TYPE_MASK_VARIATION;
  const password =
    variation === InputType.TYPE_TEXT_VARIATION_PASSWORD ||
    variation === InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
    variation === InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD;
  if (!password) return;
  field.setInputType((type & ~InputType.TYPE_MASK_VARIATION & ~InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS) | InputType.TYPE_TEXT_VARIATION_NORMAL);
}

/**
 * A MasonKit container takes both elements and React's text nodes as children, and keeps them in document
 * order. Adapted from MasonKit's React demo (triniwiz/nativescript-mason, apps/demo-react).
 */
function masonContainer(base: unknown) {
  const view = makeView(base, { childrenPolicy: 'layout' }) as new (...args: any[]) => any;
  return class MasonElement extends view {
    constructor(...args: any[]) {
      super(...args);
      this.__dominative_role = 'Layout';
    }

    __dominative_onInsertChild(child: any, ref: any) {
      if (child.nodeType === 3) {
        super.insertBefore(child, ref ?? child.nextSibling ?? null);
        return;
      }
      if (!ref) {
        if (child.nextSibling) {
          try {
            super.insertBefore(child, child.nextSibling);
            return;
          } catch {
            // The sibling isn't laid out yet; append instead.
          }
        }
        this.addChild(child);
        return;
      }
      super.__dominative_onInsertChild(child, ref);
    }

    __dominative_onRemoveChild(child: any) {
      if (child.nodeType === 3) {
        super.removeChild(child);
        return;
      }
      super.__dominative_onRemoveChild(child);
    }
  };
}
