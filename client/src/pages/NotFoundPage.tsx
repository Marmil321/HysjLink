import { Link } from 'react-router';
import { PageLayout } from '../components/PageLayout';
import { ROUTE_PATHS } from '../routePaths';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  return (
    <PageLayout title="Not found">
      <h1 className={styles.heading}>Nothing to see here</h1>
      <p className={styles.intro}>
        This page doesn’t exist, or the secret has expired, been opened, been revoked or is locked
        to a different IP address.
      </p>
      <Link to={ROUTE_PATHS.shareSecret} className={styles.link}>
        Share a new secret
      </Link>
    </PageLayout>
  );
}
