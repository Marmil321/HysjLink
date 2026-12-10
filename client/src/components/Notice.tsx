import type { HTMLAttributes } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Notice.module.css';

type NoticeProps = HTMLAttributes<HTMLDivElement>;

export function Notice({ className, ...props }: NoticeProps) {
  return <div className={joinClassNames(styles.notice, className)} {...props} />;
}
