import { cloneElement, useId, type ReactElement, type ReactNode } from "react";

export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
  }>;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error
          ? id + "-error"
          : hint
            ? id + "-hint"
            : undefined,
      })}
      {hint && <small id={id + "-hint"}>{hint}</small>}
      {error && (
        <small className="field-error" id={id + "-error"}>
          {error}
        </small>
      )}
    </div>
  );
}

export function CheckField({
  label,
  error,
  children,
}: {
  label: ReactNode;
  error?: string;
  children: ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
  }>;
}) {
  const id = useId();
  return (
    <div className="field">
      <div className="check-field">
        {cloneElement(children, {
          id,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? id + "-error" : undefined,
        })}
        <label htmlFor={id}>{label}</label>
      </div>
      {error && (
        <small className="field-error" id={id + "-error"}>
          {error}
        </small>
      )}
    </div>
  );
}
