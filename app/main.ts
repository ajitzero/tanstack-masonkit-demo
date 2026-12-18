// The edge's entry, called on boot and after every edit. Phones (NativeScript Preview) get the root
// view of a native navigation stack; a browser gets the DOM app and the function that unmounts it.
import { isNative } from './platform';

export default async function main() {
  if (isNative) return (await import('./native/main')).createRoot();
  return (await import('./web/main')).mount();
}
