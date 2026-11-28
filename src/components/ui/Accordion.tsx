import type { Faq } from "../../types";
import { Icon } from "../Icons";

export default function Accordion({ items }: { items: Faq[] }) {
  return (
    <div className="accordion">
      {items.map((item) => (
        <details key={item.question}>
          <summary>
            <span>{item.question}</span>
            <Icon name="chevron" size={20} />
          </summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
