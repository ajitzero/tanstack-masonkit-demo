import type { ReactNode, Ref } from 'react';

interface NativeElement {
  children?: ReactNode;
  ref?: Ref<any>;
  [attribute: string]: unknown;
}

/** The NativeScript views this app puts around its HTML screens. React's own types cover only HTML's tags. */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      actionbar: NativeElement;
      actionitem: NativeElement;
      bottomnavigation: NativeElement;
      contentview: NativeElement;
      gridlayout: NativeElement;
      navigationbutton: NativeElement;
      scrollview: NativeElement;
      tabview: NativeElement;
      tabviewitem: NativeElement;
    }
  }
}
