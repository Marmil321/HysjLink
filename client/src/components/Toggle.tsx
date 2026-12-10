import type { InputHTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Toggle.module.css';

type ToggleVariant = 'switch' | 'pill';

type ToggleProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> & {
  label: string;
  variant?: ToggleVariant;
};

export function Toggle({ label, variant = 'switch', className, ...props }: ToggleProps) {
  return (
    <label className={joinClassNames(styles.toggle, styles[variant], className)}>
      {label}
      <input type="checkbox" role="switch" className={styles.input} {...props} />
    </label>
  );
}
