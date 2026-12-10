import { Link } from 'react-router';
import { Card } from '../../components/Card';
import { ROUTE_PATHS } from '../../routePaths';
import styles from './ShareSecretAside.module.css';

const STEPS = [
  'We encrypt your secret before it’s saved.',
  'You send the link. Only the link can open it.',
  'It’s deleted once the views run out or it expires.',
];

export function ShareSecretAside() {
  return (
    <>
      <Card heading="How it works" variant="muted">
        <ol className={styles.steps}>
          {STEPS.map((step) => (
            <li key={step} className={styles.step}>
              {step}
            </li>
          ))}
        </ol>
        <Link to={ROUTE_PATHS.howItWorks} className={styles.link}>
          More about security
        </Link>
      </Card>
      <p className={styles.note}>No accounts. Nothing kept longer than needed.</p>
    </>
  );
}
