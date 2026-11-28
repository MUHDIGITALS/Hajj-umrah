import type { ReactNode } from "react";
import { Icon } from "../Icons";

export default function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "demo" }) {
  return (
    <div className={`notice notice--${tone}`} role="note">
      <Icon name="info" size={20} />
      <div>{children}</div>
    </div>
  );
}
