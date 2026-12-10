import type { ReactNode } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import { Footer } from './Footer';
import { Header } from './Header';
import styles from './PageLayout.module.css';

type PageLayoutProps = {
  children: ReactNode;
  aside?: ReactNode;
  hasShareLink?: boolean;
};

export function PageLayout({ children, aside, hasShareLink }: PageLayoutProps) {
  const hasAside = Boolean(aside);

  return (
    <div className={styles.page}>
      <Header hasShareLink={hasShareLink} />
      <main className={joinClassNames(styles.main, hasAside && styles.withAside)}>
        <div className={styles.content}>{children}</div>
        {hasAside && <aside className={styles.aside}>{aside}</aside>}
      </main>
      <Footer />
    </div>
  );
}
