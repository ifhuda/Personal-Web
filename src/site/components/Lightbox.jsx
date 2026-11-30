import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/** Native <dialog> lightbox: focus trap, Esc to close and backdrop come from the browser. */
export default function Lightbox({ images, index, onClose, onIndex }) {
  const ref = useRef(null);
  const open = index !== null && index !== undefined;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "ArrowRight") onIndex((index + 1) % images.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, images.length, onIndex]);

  const img = open ? images[index] : null;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[92vh] max-w-[min(96vw,1400px)] bg-transparent p-0 backdrop:bg-black/85"
    >
      {img && (
        <figure className="relative">
          <img src={img.src} alt={img.alt} className="max-h-[84vh] w-auto rounded" />
          <figcaption className="mt-2 flex items-center justify-between gap-4 text-sm text-white/80">
            <span>{img.alt}</span>
            {images.length > 1 && (
              <span>
                {index + 1} of {images.length}
              </span>
            )}
          </figcaption>
          <div className="absolute right-2 top-2 flex gap-1">
            {images.length > 1 && (
              <>
                <button type="button" aria-label="Previous image" onClick={() => onIndex((index - 1 + images.length) % images.length)} className="grid h-9 w-9 place-items-center rounded bg-black/60 text-white">
                  <ChevronLeft size={18} />
                </button>
                <button type="button" aria-label="Next image" onClick={() => onIndex((index + 1) % images.length)} className="grid h-9 w-9 place-items-center rounded bg-black/60 text-white">
                  <ChevronRight size={18} />
                </button>
              </>
            )}
            <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 place-items-center rounded bg-black/60 text-white">
              <X size={18} />
            </button>
          </div>
        </figure>
      )}
    </dialog>
  );
}
