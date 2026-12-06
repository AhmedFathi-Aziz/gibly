"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

type PendingSubmitButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "type"
> & {
  children: ReactNode;
  pendingLabel?: string;
};

export function PendingSubmitButton({
  children,
  className,
  disabled,
  pendingLabel = "جارٍ التنفيذ...",
  ...props
}: PendingSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(
        "cursor-pointer disabled:cursor-wait disabled:opacity-60",
        className,
      )}
    >
      {pending ? (
        <>
          <span>{pendingLabel}</span>
          <span
            aria-hidden="true"
            className="ms-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-e-transparent align-middle"
          />
        </>
      ) : (
        children
      )}
    </button>
  );
}
