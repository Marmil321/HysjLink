import type { HTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Card.module.css';

type CardVariant = 'plain' | 'muted';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  heading?: string;
  variant?: CardVariant;
};

export function Card({ heading, variant = 'plain', className, children, ...props }: CardProps) {
  return (
    <div className={joinClassNames(styles.card, styles[variant], className)} {...props}>
      {heading && <h2 className={styles.heading}>{heading}</h2>}
      {children}
    </div>
  );
}
