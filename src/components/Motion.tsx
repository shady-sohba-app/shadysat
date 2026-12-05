'use client';
import { motion, useReducedMotion } from 'motion/react';
export function Rise({ children, i = 0, className }: { children: React.ReactNode; i?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32, delay: reduce ? 0 : i * 0.045 }}>{children}</motion.div>
  );
}
