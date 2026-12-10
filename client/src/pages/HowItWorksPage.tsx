import { APP_NAME } from '../appInfo';
import { PageLayout } from '../components/PageLayout';

export function HowItWorksPage() {
  return (
    <PageLayout title="How it works">
      <h1>How {APP_NAME} keeps secrets safe</h1>
    </PageLayout>
  );
}
