import { Button } from './components/Button';
import { Card } from './components/Card';
import { InputField } from './components/InputField';
import { Toggle } from './components/Toggle';

export function App() {
  return (
    <>
      <Button variant="primary">Create link</Button>
      <Button>Copy</Button>
      <Button variant="danger">Yes, delete it</Button>
      <Button variant="dangerOutline">Delete now</Button>

      <InputField label="Passphrase" type="password" hint="Share it another way, like a call." />
      <InputField
        label="IP address"
        defaultValue="203.0.113"
        error="Try a full address, like 203.0.113.42"
      />

      <Toggle label="Only open from one IP" />
      <Toggle label="Require a passphrase" defaultChecked />
      <Toggle label="1 hour" variant="pill" />
      <Toggle label="1 day" variant="pill" defaultChecked />

      <Card heading="How it works" variant="muted">
        <p>We encrypt your secret before it’s saved.</p>
      </Card>
      <Card heading="Settings">
        <p>Can be opened 3 times</p>
      </Card>
    </>
  );
}
