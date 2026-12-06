import { useEffect, useState } from 'react';

const RESET_MS = 2000;

/** Copies text and reports `copied` for two seconds, for a "Copied" confirmation. */
export function useCopy(): { copied: boolean; copy: (text: string) => Promise<void> } {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard blocked (in-app browsers, insecure context): the text stays visible to copy.
    }
  };

  return { copied, copy };
}
