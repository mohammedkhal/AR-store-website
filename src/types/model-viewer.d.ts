import type { DetailedHTMLProps, HTMLAttributes } from 'react';

/** The attributes this site uses on Google's <model-viewer> web component. */
type ModelViewerAttributes = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  src: string;
  alt?: string;
  poster?: string;
  'ios-src'?: string;
  ar?: boolean;
  'ar-modes'?: string;
  'ar-scale'?: 'auto' | 'fixed';
  'ar-placement'?: 'floor' | 'wall';
  'camera-controls'?: boolean;
  'camera-orbit'?: string;
  'touch-action'?: string;
  'shadow-intensity'?: string;
  'shadow-softness'?: string;
  exposure?: string;
  'interaction-prompt'?: 'auto' | 'none';
  loading?: 'auto' | 'lazy' | 'eager';
  reveal?: 'auto' | 'manual';
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': ModelViewerAttributes;
    }
  }
}

/** The parts of the element's runtime API this site reads. */
export interface ModelViewerElement extends HTMLElement {
  readonly canActivateAR: boolean;
  readonly loaded: boolean;
  getDimensions(): { x: number; y: number; z: number };
  activateAR(): Promise<void>;
}

declare global {
  interface Window {
    ModelViewerElement?: { dracoDecoderLocation?: string };
  }
}
