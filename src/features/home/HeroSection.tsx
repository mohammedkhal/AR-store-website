import { ArrowDown, BadgeCheck, Box, ShieldCheck, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Picture } from '@/components/ui/Picture';
import { getOfferById } from '@/features/offers/offers.repository';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { formatNumber } from '@/lib/format';

/** The offer the hero photo shows. If it is ever removed, the photo simply stops linking. */
const HERO_OFFER_ID = 'sofa-sage-3-seat';
const HERO_IMAGE = '/media/home/hero-sofa';

export function HeroSection() {
  const t = useT();
  const href = useLocalizedHref();
  const trust = [
    { icon: BadgeCheck, text: t('home.heroTrust1') },
    { icon: Wallet, text: t('home.heroTrust2') },
    { icon: ShieldCheck, text: t('home.heroTrust3') },
  ];

  return (
    <section aria-labelledby="hero-title" className="overflow-hidden">
      <div className="page-wrap grid items-center gap-8 pb-12 pt-8 md:grid-cols-[1fr_1.1fr] md:gap-10 md:py-16 lg:py-20">
        <div>
          <p className="eyebrow animate-enter">{t('home.heroEyebrow')}</p>
          <h1
            id="hero-title"
            className="mt-3 animate-enter text-balance font-display text-display font-bold text-primary [animation-delay:70ms]"
          >
            {t('home.heroTitle')}
          </h1>
          <p className="mt-4 max-w-md animate-enter text-lg leading-relaxed text-ink-muted [animation-delay:140ms]">
            {t('home.heroSubtitle')}
          </p>
          <div className="mt-7 flex animate-enter flex-wrap gap-3 [animation-delay:210ms]">
            <a href="#offers" className="btn-action">
              {t('home.heroCta')}
              <ArrowDown className="h-5 w-5" aria-hidden="true" />
            </a>
            <Link to={href('/how-it-works')} className="btn-quiet">
              {t('nav.howItWorks')}
            </Link>
          </div>
          <ul className="mt-7 flex animate-enter flex-wrap gap-2 [animation-delay:280ms]">
            {trust.map(({ icon: Icon, text }) => (
              <li key={text} className="chip">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

/** The sofa inside an AR camera frame, with its real width drawn under it. */
function HeroVisual() {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();
  const offer = getOfferById(HERO_OFFER_ID);

  const frame = (
    <div className="relative bg-bg px-5 pb-16 pt-14 sm:px-10">
      <ScanCorners />
      <span className="absolute inset-x-0 top-3 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-on shadow-card">
        <Box className="h-3.5 w-3.5" aria-hidden="true" />
        {t('home.heroTrueSize')}
      </span>
      <Picture
        src={HERO_IMAGE}
        alt={t('home.heroVisualAlt')}
        sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"
        priority
        imgClassName="h-auto w-full mix-blend-multiply transition-transform duration-slow ease-out group-hover:scale-[1.02]"
      />
      {offer && (
        <DimensionLine
          label={`${formatNumber(offer.dimensionsCm.w, locale)} ${t('common.cm')}`}
          description={t('offer.width')}
        />
      )}
    </div>
  );

  return (
    <div className="animate-enter [animation-delay:120ms]">
      {offer ? (
        <Link to={href(`/offer/${offer.id}`)} className="group block rounded-xl" tabIndex={-1}>
          {frame}
        </Link>
      ) : (
        frame
      )}
    </div>
  );
}

function ScanCorners() {
  const corner = 'absolute h-10 w-10 border-action md:h-14 md:w-14';
  return (
    <span aria-hidden="true">
      <span className={`${corner} left-0 top-0 rounded-tl-xl border-l-4 border-t-4`} />
      <span className={`${corner} right-0 top-0 rounded-tr-xl border-r-4 border-t-4`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-xl border-b-4 border-l-4`} />
      <span className={`${corner} bottom-0 right-0 rounded-br-xl border-b-4 border-r-4`} />
    </span>
  );
}

function DimensionLine({ label, description }: { label: string; description: string }) {
  return (
    <span className="absolute inset-x-10 bottom-5 flex items-center gap-2 text-primary sm:inset-x-16">
      <Tick />
      <span className="h-px flex-1 bg-primary/50" />
      <span className="rounded-full bg-surface px-2.5 py-0.5 text-sm font-semibold shadow-card">
        <span className="sr-only">{description}: </span>
        {label}
      </span>
      <span className="h-px flex-1 bg-primary/50" />
      <Tick />
    </span>
  );
}

const Tick = (): ReactNode => <span className="h-3 w-px bg-primary/60" />;
