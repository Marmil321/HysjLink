import type { HTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './VisuallyHidden.module.css';

type VisuallyHiddenProps = HTMLAttributes<HTMLSpanElement>;

export function VisuallyHidden({ className, ...props }: VisuallyHiddenProps) {
  return <span className={joinClassNames(styles.visuallyHidden, className)} {...props} />;
}
