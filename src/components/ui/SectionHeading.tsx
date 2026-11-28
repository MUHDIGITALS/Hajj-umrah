import type { ReactNode } from "react";

interface Props {
  title: ReactNode;
  text?: ReactNode;
  align?: "left" | "center";
  tone?: "dark" | "light";
  as?: "h1" | "h2";
  id?: string;
}

export default function SectionHeading({ title, text, align = "left", tone = "dark", as: Tag = "h2", id }: Props) {
  return (
    <div className={`section-heading section-heading--${align} section-heading--${tone}`}>
      <Tag id={id}>{title}</Tag>
      {text && <p>{text}</p>}
    </div>
  );
}
