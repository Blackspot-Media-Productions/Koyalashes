import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { MouseEvent, ReactNode } from "react";

type BaseProps = {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  action?: (e: MouseEvent) => void;
};

type ButtonProps = BaseProps & {
  as?: "button";
  type?: "button" | "submit" | "reset";
};

type InternalLinkProps = BaseProps & {
  as: "link";
  /** App route, e.g. "/products". Use `search` for query parameters. */
  to: string;
  search?: Record<string, unknown>;
};

type ExternalLinkProps = BaseProps & {
  as: "external";
  href: string;
};

type Props = ButtonProps | InternalLinkProps | ExternalLinkProps;

const baseClassName =
  "inline-flex items-center justify-center gap-2 bg-primary text-near-black px-6 py-3.5 transition-opacity hover:opacity-90";
const disabledClassName = "bg-off-white text-muted cursor-default pointer-events-none";

export default function Button(props: Props) {
  // Caller classes come last so they override the defaults.
  const className = cn(baseClassName, props.disabled && disabledClassName, props.className);

  if (props.as === "external") {
    return (
      <a
        href={props.disabled ? undefined : props.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        aria-disabled={props.disabled}
        onClick={props.action}
      >
        {props.children}
      </a>
    );
  }

  if (props.as === "link") {
    return (
      <Link
        to={props.to}
        search={props.search as never}
        className={className}
        disabled={props.disabled}
        onClick={props.action}
      >
        {props.children}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      onClick={props.action}
      disabled={props.disabled}
      className={className}
    >
      {props.children}
    </button>
  );
}
