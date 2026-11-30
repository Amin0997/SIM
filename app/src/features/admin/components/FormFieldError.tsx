import { cn } from '@/lib/utils';

interface FormFieldErrorProps {
  id?: string;
  message?: string;
  className?: string;
}

/** Сообщение об ошибке под полем формы (role=alert для скринридеров). */
export function FormFieldError({ id, message, className }: FormFieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className={cn('text-xs font-medium text-red-600', className)}>
      {message}
    </p>
  );
}
