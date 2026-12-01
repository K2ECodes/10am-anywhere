import Link from "next/link";
import Icon, { type IconName } from "./Icons";

// The same compact header on every engine page: what this page is for, in one
// line, and the main thing to do here.
export default function PageHead({ title, desc, action, children }: {
  title: string;
  desc: string;
  action?: { href: string; label: string; icon?: IconName };
  children?: React.ReactNode;
}) {
  return (
    <header className="eng-pagehead">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action ? (
        <Link href={action.href} className="eng-btn eng-btn-icon">
          {action.icon ? <Icon name={action.icon} size={18} /> : null}
          {action.label}
        </Link>
      ) : null}
      {children}
    </header>
  );
}

// Long explanations live behind this, so the tools come first.
export function HowItWorks({ title = "How it works", children }: { title?: string; children: React.ReactNode }) {
  return (
    <details className="eng-how">
      <summary>{title}</summary>
      <div className="eng-how-body">{children}</div>
    </details>
  );
}
