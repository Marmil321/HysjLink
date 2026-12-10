import { useEffect, useState } from 'react';

const COPIED_RESET_MS = 2000;

export function useCopyToClipboard(onCopyFailed: () => void) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timeoutId = setTimeout(() => setIsCopied(false), COPIED_RESET_MS);
    return () => clearTimeout(timeoutId);
  }, [isCopied]);

  function copy(text: string) {
    navigator.clipboard.writeText(text).then(() => setIsCopied(true), onCopyFailed);
  }

  return { isCopied, copy };
}
