import type { HTMLAttributes, Ref } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Card.module.css';

type CardVariant = 'plain' | 'muted';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  heading?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  variant?: CardVariant;
};

export function Card({
  heading,
  headingRef,
  variant = 'plain',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div className={joinClassNames(styles.card, styles[variant], className)} {...props}>
      {heading && (
        <h2 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={styles.heading}>
          {heading}
        </h2>
      )}
      {children}
    </div>
  );
}
