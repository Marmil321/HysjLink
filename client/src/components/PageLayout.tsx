import type { ReactNode } from 'react';
import { APP_NAME } from '../appInfo';
import { joinClassNames } from '../utils/joinClassNames';
import { Footer } from './Footer';
import { Header } from './Header';
import styles from './PageLayout.module.css';

type PageLayoutProps = {
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
  hasShareLink?: boolean;
};

export function PageLayout({ title, children, aside, hasShareLink }: PageLayoutProps) {
  const hasAside = Boolean(aside);

  return (
    <div className={styles.page}>
      <title>{`${title} – ${APP_NAME}`}</title>
      <Header hasShareLink={hasShareLink} />
      <main className={joinClassNames(styles.main, hasAside && styles.withAside)}>
        <div className={styles.content}>{children}</div>
        {hasAside && <aside className={styles.aside}>{aside}</aside>}
      </main>
      <Footer />
    </div>
  );
}
