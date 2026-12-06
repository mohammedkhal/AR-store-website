import { Check, Link2, Share2 } from 'lucide-react';
import { useT } from '@/i18n/locale-context';
import { whatsAppLink } from '@/lib/whatsapp';
import { useCopy } from './use-copy';

type ShareButtonProps = {
  /** Shown in the share sheet and the WhatsApp message, before the link. */
  text: string;
  url: string;
  label: string;
  onShare?: () => void;
};

/**
 * "Send it to your family": the phone's own share sheet where there is one, otherwise a WhatsApp
 * message to a contact the visitor picks. Plus a plain copy-link button.
 */
export function ShareButton({ text, url, label, onShare }: ShareButtonProps) {
  const t = useT();
  const { copied, copy } = useCopy();

  const share = async () => {
    onShare?.();
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    window.open(whatsAppLink('', `${text}\n${url}`), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex gap-2">
      <button type="button" onClick={share} className="btn-quiet flex-1 px-4">
        <Share2 className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      <button
        type="button"
        onClick={() => copy(url)}
        className="btn-quiet w-12 shrink-0 px-0"
        aria-label={copied ? t('common.linkCopied') : t('common.copyLink')}
        title={copied ? t('common.linkCopied') : t('common.copyLink')}
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
