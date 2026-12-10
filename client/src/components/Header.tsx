import { Link, NavLink } from 'react-router';
import { APP_NAME } from '../appInfo';
import logoUrl from '../assets/logo.svg';
import { ROUTE_PATHS } from '../routePaths';
import { joinClassNames } from '../utils/joinClassNames';
import styles from './Header.module.css';

type HeaderProps = {
  hasShareLink?: boolean;
};

function getNavLinkClassName({ isActive }: { isActive: boolean }) {
  return joinClassNames(styles.link, isActive && styles.active);
}

export function Header({ hasShareLink = true }: HeaderProps) {
  return (
    <header className={styles.header}>
      <Link to={ROUTE_PATHS.shareSecret} className={styles.logo}>
        <img src={logoUrl} alt={APP_NAME} className={styles.logoImage} />
      </Link>
      <nav aria-label="Main" className={styles.nav}>
        {hasShareLink && (
          <NavLink to={ROUTE_PATHS.shareSecret} end className={getNavLinkClassName}>
            Share a secret
          </NavLink>
        )}
        <NavLink to={ROUTE_PATHS.howItWorks} className={getNavLinkClassName}>
          How it works
        </NavLink>
      </nav>
    </header>
  );
}
