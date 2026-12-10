import type { ButtonHTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerOutline';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export function Button({
  variant = 'secondary',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={joinClassNames(styles.button, styles[variant], className)}
      {...props}
    />
  );
}
