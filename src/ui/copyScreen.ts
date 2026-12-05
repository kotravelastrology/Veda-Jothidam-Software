'use client';

/**
 * PL9 File > Copy screen to Clipboard: what is on the screen of the page's content (the part of the <main> area scrolled into view,
 * without the menu bar or the phone tabs) as a PNG image on the clipboard, to paste into a letter, a chat or a document. Where the browser cannot put an image on the clipboard (an
 * older browser, or the page not served over https/localhost) the image is saved as a file instead.
 */

export type CopyScreenResult = 'copied' | 'downloaded';

/** The area that is copied: the page's main content, or the whole body if a page has no <main>. */
export function screenArea(doc: Document = document): HTMLElement {
  return (doc.querySelector('main') as HTMLElement | null) ?? doc.body;
}

/** Leave out what is not the page: anything marked data-no-capture (the menu bar, drawers, toasts). */
export function keepInCopy(node: Node): boolean {
  return !(node instanceof HTMLElement && node.dataset && node.dataset.noCapture !== undefined);
}

/** A file name that sorts by time: kotravel-screen-2026-12-05-1432.png */
export function screenFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `kotravel-screen-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.png`;
}

async function renderPng(node: HTMLElement): Promise<Blob> {
  const { toBlob } = await import('html-to-image');
  const bg = getComputedStyle(document.body).backgroundColor || '#ffffff';
  const blob = await toBlob(node, {
    backgroundColor: bg,
    pixelRatio: Math.min(2, window.devicePixelRatio || 1),
    filter: keepInCopy,
    // the part in view: the whole page would be far taller than a canvas may be (16384 px) and would come out shrunk;
    // the copy is shifted up by the scroll and cut to the visible height
    width: node.clientWidth,
    height: node.clientHeight,
    style: { marginTop: `-${node.scrollTop}px`, height: `${node.scrollTop + node.clientHeight}px`, overflow: 'hidden' },
  });
  if (!blob) throw new Error('the page could not be drawn as an image');
  return blob;
}

function download(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = screenFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copies the screen; resolves to how the image was delivered. Call it straight from the click (browsers want a user gesture). */
export async function copyScreenToClipboard(): Promise<CopyScreenResult> {
  const node = screenArea();
  const canClip = typeof window !== 'undefined' && window.isSecureContext && !!navigator.clipboard?.write && typeof ClipboardItem !== 'undefined';
  if (canClip) {
    // the item is given a promise, so the clipboard write starts inside the click (Safari needs that) while the image is drawn
    const png = renderPng(node);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      return 'copied';
    } catch {
      download(await png); // refused (permission, focus): the file instead
      return 'downloaded';
    }
  }
  download(await renderPng(node));
  return 'downloaded';
}
