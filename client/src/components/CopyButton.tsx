import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { Button, type ButtonVariant } from './Button';
import { VisuallyHidden } from './VisuallyHidden';

type CopyButtonProps = {
  text: string;
  label: string;
  idleText: string;
  variant?: ButtonVariant;
  className?: string;
  onCopyFailed: () => void;
};

export function CopyButton({
  text,
  label,
  idleText,
  variant,
  className,
  onCopyFailed,
}: CopyButtonProps) {
  const { isCopied, copy } = useCopyToClipboard(onCopyFailed);

  return (
    <>
      <Button variant={variant} className={className} onClick={() => copy(text)}>
        {isCopied ? 'Copied' : idleText}
      </Button>
      <VisuallyHidden aria-live="polite">{isCopied ? `${label} copied` : ''}</VisuallyHidden>
    </>
  );
}
