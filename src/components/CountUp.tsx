'use client';
// Numbers render at their real value on first paint: a stat that lands wrong is worse than no animation.
export default function CountUp({ n, locale }: { n: number; locale: string }) {
  return <>{new Intl.NumberFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en').format(n)}</>;
}
