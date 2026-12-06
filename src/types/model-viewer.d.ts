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
  'max-camera-orbit'?: string;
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
export type Vector3 = { x: number; y: number; z: number };

/** The `ar-status` event's `detail.status`: AR in the browser (WebXR) moves through these. */
export type ARStatus = 'not-presenting' | 'session-started' | 'object-placed' | 'failed';

export interface ModelViewerElement extends HTMLElement {
  readonly canActivateAR: boolean;
  readonly loaded: boolean;
  cameraOrbit: string;
  cameraTarget: string;
  fieldOfView: string;
  /** The model's size in metres. */
  getDimensions(): Vector3;
  getBoundingBoxCenter(): Vector3;
  /** The camera's current angles (radians) and distance (metres). */
  getCameraOrbit(): { theta: number; phi: number; radius: number };
  /** Where a hotspot sits on the canvas now, in CSS pixels. */
  queryHotspot(name: string): { canvasPosition: Vector3; facingCamera: boolean } | null;
  jumpCameraToGoal(): void;
  activateAR(): Promise<void>;
}

declare global {
  interface Window {
    ModelViewerElement?: { dracoDecoderLocation?: string };
  }
}
