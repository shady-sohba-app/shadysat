'use client';
import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
export default function CountUp({ n, locale }: { n: number; locale: string }) {
  const reduce = useReducedMotion(); const [v, setV] = useState(reduce || n === 0 ? n : 0); const done = useRef(false);
  useEffect(() => { if (reduce || n === 0 || done.current) { setV(n); return; } done.current = true; const c = animate(0, n, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [n, reduce]);
  return <>{new Intl.NumberFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en').format(v)}</>;
}
