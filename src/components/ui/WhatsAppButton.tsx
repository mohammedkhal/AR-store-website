import { MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT } from '@/i18n/locale-context';
import { config, isWhatsAppConfigured } from '@/lib/config';
import { whatsAppLink } from '@/lib/whatsapp';

type WhatsAppButtonProps = {
  message: string;
  children: ReactNode;
  variant?: 'action' | 'primary' | 'quiet';
  className?: string;
  onClick?: () => void;
};

/**
 * Opens a chat with the business number and a prefilled message. Until the number is
 * configured it renders disabled with a visible note, never a link to a made-up number.
 */
export function WhatsAppButton({
  message,
  children,
  variant = 'primary',
  className = '',
  onClick,
}: WhatsAppButtonProps) {
  const t = useT();
  const classes = `btn-${variant} ${className}`;

  if (!isWhatsAppConfigured()) {
    return (
      <span className="inline-flex flex-col gap-1.5">
        <button type="button" className={classes} disabled>
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          {children}
        </button>
        <span className="text-xs text-ink-muted">{t('common.whatsappNotConfigured')}</span>
      </span>
    );
  }

  return (
    <a
      href={whatsAppLink(config.businessWhatsApp, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={classes}
      onClick={onClick}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {children}
    </a>
  );
}
