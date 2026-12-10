import type { HTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './MonoText.module.css';

type MonoTextProps = HTMLAttributes<HTMLSpanElement>;

export function MonoText({ className, ...props }: MonoTextProps) {
  return <span className={joinClassNames(styles.monoText, className)} {...props} />;
}
