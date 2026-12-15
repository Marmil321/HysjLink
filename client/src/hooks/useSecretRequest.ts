import { useEffect } from 'react';

export function useSecretRequest<Result>(
  load: () => Promise<Result>,
  onLoaded: (result: Result) => void,
) {
  useEffect(() => {
    let isCurrent = true;
    void load().then((result) => {
      if (isCurrent) {
        onLoaded(result);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [load, onLoaded]);
}
