import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "../../router";
import { Icon } from "../Icons";

type Variant = "primary" | "secondary" | "gold" | "ghost-light";

interface Common {
  variant?: Variant;
  arrow?: boolean;
  block?: boolean;
  children: ReactNode;
  className?: string;
}

type LinkButton = Common & { to: string; href?: never };
type ExternalButton = Common & { href: string; to?: never };
type NativeButton = Common & { to?: never; href?: never } & ButtonHTMLAttributes<HTMLButtonElement>;

export type ButtonProps = LinkButton | ExternalButton | NativeButton;

export default function Button(props: ButtonProps) {
  const { variant = "primary", arrow, block, children, className = "", ...rest } = props;
  const cls = `btn btn--${variant}${block ? " btn--block" : ""} ${className}`.trim();
  const inner = (
    <>
      <span>{children}</span>
      {arrow && <Icon name="arrow" size={20} strokeWidth={2} />}
    </>
  );

  if ("to" in props && props.to) {
    return (
      <Link to={props.to} className={cls}>
        {inner}
      </Link>
    );
  }
  if ("href" in props && props.href) {
    return (
      <a href={props.href} className={cls} target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    );
  }
  const { to: _t, href: _h, ...btn } = rest as ButtonHTMLAttributes<HTMLButtonElement> & { to?: string; href?: string };
  return (
    <button type="button" {...btn} className={cls}>
      {inner}
    </button>
  );
}
