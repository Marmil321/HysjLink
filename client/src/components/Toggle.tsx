import type { InputHTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Toggle.module.css';

type ToggleVariant = 'switch' | 'pill';

type ToggleType = 'checkbox' | 'radio';

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> & {
  label: string;
  variant?: ToggleVariant;
  type?: ToggleType;
};

export function Toggle({
  label,
  variant = 'switch',
  type = 'checkbox',
  className,
  ...props
}: ToggleProps) {
  const role = type === 'checkbox' ? 'switch' : undefined;

  return (
    <label className={joinClassNames(styles.toggle, styles[variant], className)}>
      {label}
      <input type={type} role={role} className={styles.input} {...props} />
    </label>
  );
}
