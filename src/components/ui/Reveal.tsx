import type { ReactNode } from "react";
import { useReveal } from "../../hooks/useReveal";

/** One-time fade-up used sparingly on major blocks. */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
