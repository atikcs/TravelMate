import {
  createContext,
  forwardRef,
  useContext,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { CircleAlert } from 'lucide-react';
import { cx } from '../../lib/cx';

interface FieldContextValue {
  id?: string;
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
}

const FieldContext = createContext<FieldContextValue>({});

export interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Labels a control and shares its id, error and description with the nested
 * Input / Textarea / Select through context, so callers do not repeat ids.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  children,
  className,
}: FieldProps) {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  const errorId = error ? `${htmlFor}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('field', className)}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="field-required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <FieldContext.Provider
        value={{ id: htmlFor, describedBy, invalid: Boolean(error), required }}
      >
        {children}
      </FieldContext.Provider>
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          <CircleAlert size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Marks the control invalid and wires `aria-invalid`. */
  error?: boolean | string | null;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    error,
    id,
    required,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const field = useContext(FieldContext);
  const invalid = Boolean(error) || field.invalid;
  const describedBy = [ariaDescribedBy, field.describedBy].filter(Boolean).join(' ') || undefined;

  return (
    <input
      ref={ref}
      id={id ?? field.id}
      required={required ?? field.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cx('input', className)}
      {...rest}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean | string | null;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    className,
    error,
    id,
    required,
    rows = 4,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const field = useContext(FieldContext);
  const invalid = Boolean(error) || field.invalid;
  const describedBy = [ariaDescribedBy, field.describedBy].filter(Boolean).join(' ') || undefined;

  return (
    <textarea
      ref={ref}
      id={id ?? field.id}
      rows={rows}
      required={required ?? field.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cx('textarea', className)}
      {...rest}
    />
  );
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean | string | null;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    className,
    error,
    id,
    required,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const field = useContext(FieldContext);
  const invalid = Boolean(error) || field.invalid;
  const describedBy = [ariaDescribedBy, field.describedBy].filter(Boolean).join(' ') || undefined;

  return (
    <select
      ref={ref}
      id={id ?? field.id}
      required={required ?? field.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cx('select', className)}
      {...rest}
    />
  );
});
