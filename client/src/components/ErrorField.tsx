import type { HTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './ErrorField.module.css';

type ErrorFieldProps = HTMLAttributes<HTMLParagraphElement>;

export function ErrorField({ className, children, ...props }: ErrorFieldProps) {
  return (
    <p className={joinClassNames(styles.errorField, className)} {...props}>
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3l10 10M13 3L3 13" />
      </svg>
      {children}
    </p>
  );
}
