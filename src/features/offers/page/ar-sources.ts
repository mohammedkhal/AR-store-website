/** Text the phone's own AR app shows with the model. */
export type ARText = {
  /** The measured sizes, e.g. «العرض 52 · العمق 58 · الارتفاع 100 سم». */
  sizes: string;
  /** The offer's title. */
  title: string;
  /** Quick Look's button. Without it, Quick Look shows no banner at all. */
  action?: string;
};

const encode = (params: Record<string, string | undefined>) =>
  Object.entries(params)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');

/**
 * Model URLs that carry the sizes into the AR apps outside the browser, where the page's size
 * labels can't follow. model-viewer passes both through:
 * - Scene Viewer (Android) shows `title` from the query string. It cuts it after 60 characters,
 *   so the sizes come first.
 * - Quick Look (iPhone) shows a banner from the fragment: `checkoutTitle`, `checkoutSubtitle`
 *   and the `callToAction` button. When model-viewer makes the USDZ itself, it copies the
 *   fragment from `src`.
 * The browser drops the fragment and the server ignores the query when it fetches the file.
 */
export function arSources(model: { glb: string; usdz?: string }, text: ARText) {
  const banner = encode({
    checkoutTitle: text.title,
    checkoutSubtitle: text.sizes,
    callToAction: text.action,
  });
  return {
    src: `${model.glb}?${encode({ title: `${text.sizes} · ${text.title}` })}#${banner}`,
    iosSrc: model.usdz ? `${model.usdz}#${banner}` : undefined,
  };
}
