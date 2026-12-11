import type { HTMLAttributes, Ref } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Card.module.css';

type CardVariant = 'plain' | 'muted' | 'danger';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  heading?: string;
  focusHeadingRef?: Ref<HTMLHeadingElement>;
  variant?: CardVariant;
};

export function Card({
  heading,
  focusHeadingRef,
  variant = 'plain',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div className={joinClassNames(styles.card, styles[variant], className)} {...props}>
      {heading && (
        <h2
          ref={focusHeadingRef}
          tabIndex={focusHeadingRef ? -1 : undefined}
          className={styles.heading}
        >
          {heading}
        </h2>
      )}
      {children}
    </div>
  );
}
