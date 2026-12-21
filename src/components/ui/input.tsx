import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  mono?: boolean;
  error?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", mono = false, error = false, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "w-full px-gutter-md py-2 bg-surface-container-low text-on-surface border border-outline-variant rounded placeholder:text-on-surface-variant transition-colors duration-state-change ease-state-change focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          mono ? "font-mono text-mono-md tabular-nums" : "font-body text-body-md",
          error && "border-error focus:border-error focus:ring-error",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  mono?: boolean;
  error?: boolean;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, mono = false, error = false, children, ...props }, ref) => {
    return (
      <select
        className={cn(
          "w-full px-gutter-md py-2 bg-surface-container-low text-on-surface border border-outline-variant rounded transition-colors duration-state-change ease-state-change focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          mono ? "font-mono text-mono-md" : "font-body text-body-md",
          error && "border-error focus:border-error focus:ring-error",
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "w-full px-gutter-md py-2 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded placeholder:text-on-surface-variant transition-colors duration-state-change ease-state-change focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-error focus:border-error focus:ring-error",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Input, Select, Textarea };
