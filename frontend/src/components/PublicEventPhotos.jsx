import { useState } from "react";
import { Expand } from "lucide-react";
import { fileUrl } from "@/lib/api";

// Only uploaded files live on the API host. Bundled artwork is served by the frontend.
const photoUrl = (value) => {
  if (typeof value !== "string") return null;
  const path = value.trim().replaceAll("\\", "/");
  if (/^https?:\/\//i.test(path)) return path;
  if (/^\/?uploads\//.test(path)) return fileUrl(path.startsWith("/") ? path : `/${path}`);
  return /^\/(?!\/)/.test(path) ? path : null;
};

// The community collage has two photos across the top and three along the bottom.
const fallback = "/event.jpeg";
const previewCrops = [
  "left-0 w-[200%] -translate-y-1/4",
  "right-0 w-[200%] -translate-y-1/4",
  "left-0 w-[300%] -translate-y-3/4",
  "right-0 w-[300%] -translate-y-3/4",
  "left-1/2 w-[300%] -translate-x-1/2 -translate-y-3/4",
  "w-full h-full object-cover -translate-y-1/2",
];

export const PublicEventPhotos = ({ event, previewIndex }) => {
  const [failed, setFailed] = useState([]);
  const [selected, setSelected] = useState(null);
  const sources = [event.image_url, ...(event.photos || [])].map(photoUrl);
  const photos = [...new Set(sources)].filter((src) => src && !failed.includes(src));
  const current = photos.includes(selected) ? selected : photos[0];
  const discard = (src) => setFailed((prev) => prev.includes(src) ? prev : [...prev, src]);

  if (previewIndex !== undefined) {
    const crop = previewCrops[previewIndex % previewCrops.length];
    return (
      <div className="relative h-full transition-transform duration-300 group-hover:scale-105">
        <img
          key={current || fallback}
          src={current || fallback}
          onError={current ? () => discard(current) : undefined}
          alt=""
          loading="lazy"
          className={current ? "size-full object-cover" : `absolute top-1/2 max-w-none ${crop}`}
        />
      </div>
    );
  }

  return (
    <figure className="min-w-0">
      <a
        href={current || fallback}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open full-size photo in a new tab"
        className="group relative block overflow-hidden rounded-2xl bg-slate-100 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700"
      >
        <img
          key={current || fallback}
          src={current || fallback}
          onError={current ? () => discard(current) : undefined}
          alt={current ? `${event.event_name} — photo ${photos.indexOf(current) + 1}` : "TRACE Angel X community events"}
          className="aspect-[4/3] w-full object-cover sm:aspect-[16/10]"
        />
        <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-slate-950/75 text-white group-hover:bg-primary-800">
          <Expand className="size-5" />
        </span>
        {!current && (
          <span className="absolute bottom-4 left-4 rounded-lg bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-white">
            TRACE Angel X community
          </span>
        )}
      </a>
      {photos.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {photos.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={current === src}
              onClick={() => setSelected(src)}
              className="h-14 w-20 overflow-hidden rounded-lg ring-primary-700 ring-offset-2 aria-pressed:ring-2 focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <img src={src} alt="" loading="lazy" onError={() => discard(src)} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </figure>
  );
};
