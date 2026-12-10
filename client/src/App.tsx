import { Button } from './components/Button';
import { Card } from './components/Card';
import { CopyField } from './components/CopyField';
import { InputField } from './components/InputField';
import { MonoText } from './components/MonoText';
import { Notice } from './components/Notice';
import { PageLayout } from './components/PageLayout';
import { Toggle } from './components/Toggle';

export function App() {
  return (
    <PageLayout
      aside={
        <>
          <Card heading="How it works" variant="muted">
            <p>We encrypt your secret before it’s saved.</p>
          </Card>
          <Card heading="Settings">
            <p>Can be opened 3 times</p>
          </Card>
        </>
      }
    >
      <div>
        <Button variant="primary">Create link</Button>
        <Button>Copy</Button>
        <Button variant="danger">Yes, delete it</Button>
        <Button variant="dangerOutline">Delete now</Button>
      </div>

      <InputField label="Passphrase" type="password" hint="Share it another way, like a call." />
      <InputField
        label="IP address"
        defaultValue="203.0.113"
        error="Try a full address, like 203.0.113.42"
      />

      <Toggle label="Only open from one IP" />
      <Toggle label="Require a passphrase" defaultChecked />
      <div>
        <Toggle label="1 hour" variant="pill" />
        <Toggle label="1 day" variant="pill" defaultChecked />
      </div>

      <CopyField
        label="Secret link"
        value="https://hysj.link/s/k7QpVb2x92#Zk4mR8vT"
        copyText="Copy link"
        buttonVariant="primary"
      />
      <CopyField label="Manage link" value="https://hysj.link/m/9xTq" />

      <Notice>Remember to send the passphrase separately, not in the same chat.</Notice>

      <p>
        Only works from <MonoText>203.0.113.42</MonoText>
      </p>
    </PageLayout>
  );
}
