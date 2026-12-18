import { isNative } from '../platform';

/** A page's headline. Phones show the route's title in the native header instead, large until you scroll. */
export function Hero({ eyebrow, title }: { eyebrow: string; title: string }) {
  if (isNative) return null;
  return (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="hero-title">{title}</h1>
    </>
  );
}
