import { Button } from './components/Button';
import { InputField } from './components/InputField';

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
    </>
  );
}
