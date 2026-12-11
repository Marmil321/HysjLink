import { Link } from 'react-router';
import { PageLayout } from '../components/PageLayout';
import { ROUTE_PATHS } from '../routePaths';
import styles from './HowItWorksPage.module.css';

export function HowItWorksPage() {
  return (
    <PageLayout title="How it works">
      <h1>This page is a work in progress</h1>
      <Link to={ROUTE_PATHS.shareSecret} className={styles.link}>
        Go back to sending secrets
      </Link>
    </PageLayout>
  );
}
