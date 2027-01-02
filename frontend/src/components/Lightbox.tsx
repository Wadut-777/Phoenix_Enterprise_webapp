import { useState } from 'react';

type Photo = { image?: string; caption?: string; alt?: string };

/** Full-screen photo viewer with keyboard and arrow navigation. */
export function Lightbox({ photos, index, onClose, onIndex }: { photos: Photo[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const cur = photos[index];
  if (!cur) return null;
  const move = (d: number) => onIndex((index + d + photos.length) % photos.length);
  return (
    <div
      role="dialog" aria-modal="true" aria-label="Photo viewer" tabIndex={-1} ref={(el) => el?.focus()}
      className="fixed inset-0 z-[90] grid place-items-center bg-ink/95 p-4 outline-none"
      onClick={onClose}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
    >
      <button className="absolute right-5 top-5 text-4xl text-paper" aria-label="Close" onClick={onClose}>×</button>
      {photos.length > 1 && <>
        <button className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-4xl text-paper" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); move(-1); }}>‹</button>
        <button className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-4xl text-paper" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); move(1); }}>›</button>
      </>}
      <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <img src={cur.image} alt={cur.alt || cur.caption || ''} className="max-h-[80vh] w-auto object-contain" />
        {cur.caption && <figcaption className="mt-3 text-center text-sm text-paper/80">{cur.caption}</figcaption>}
      </figure>
    </div>
  );
}

export function useLightbox() {
  const [open, setOpen] = useState<number | null>(null);
  return { open, setOpen };
}
