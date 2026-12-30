import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, FileText, Play, Presentation } from "lucide-react";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import { formatDate, formatLabel } from "@/lib/format";
import { api, fileUrl, getErrorMessage } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { getMyPitchSubmissions } from "@/api/programme";
import { useFetch } from "@/hooks/useFetch";

// Existing uploads need an authenticated request. Fetch only when the member plays one.
const PitchVideo = ({ pitch, localFile }) => {
  const [requested, setRequested] = useState(false);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!localFile && !requested) return;
    const controller = new AbortController();
    let objectUrl;
    const load = async () => {
      try {
        const blob = localFile || (await api.get(fileUrl(pitch.file_url), {
          responseType: "blob", signal: controller.signal,
        })).data;
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    };
    load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [localFile, requested, pitch.file_url]);

  if (failed) return <p className="bg-slate-50 p-4 text-sm text-slate-600">Preview unavailable. Download the video to watch it.</p>;
  if (url) return <video controls playsInline autoPlay={requested} preload="metadata" aria-label={pitch.file_name}
    className="aspect-video w-full bg-slate-950 object-contain" src={url} onError={() => setFailed(true)} />;
  return (
    <button type="button" disabled={requested} onClick={() => setRequested(true)}
      className="flex aspect-video w-full items-center justify-center gap-2 bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800">
      {requested ? <Spinner /> : <><Play className="size-5" /> Play video</>}
    </button>
  );
};

const PitchCard = ({ pitch, localFile }) => {
  const video = pitch.media_type === "PITCH_VIDEO";
  const open = async () => {
    try {
      if (video) await downloadFile(fileUrl(pitch.file_url), pitch.file_name);
      else await openFile(fileUrl(pitch.file_url));
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to open pitch file"));
    }
  };
  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      {video ? <PitchVideo pitch={pitch} localFile={localFile} /> : (
        <button type="button" onClick={open} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-orange-50 text-sm font-semibold text-orange-800 hover:bg-orange-100">
          <FileText className="size-9" /> Open deck
        </button>
      )}
      <div className="space-y-2 p-4">
        <h3 className="truncate text-sm font-semibold" title={pitch.file_name}>{pitch.file_name || "Pitch submission"}</h3>
        <p className="text-xs text-slate-500">{formatLabel(pitch.pitch_type)} · {formatDate(pitch.createdAt)}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={pitch.status} />
          {video && <button type="button" onClick={open} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">
            <Download className="size-4" /> Download
          </button>}
        </div>
        {pitch.review_notes && <p className="text-sm whitespace-pre-wrap text-slate-600">{pitch.review_notes}</p>}
      </div>
    </article>
  );
};

export const StartupPitches = () => {
  const { data, loading, error, refetch } = useFetch(getMyPitchSubmissions);
  const pitches = data?.data || [];
  return (
    <section id="pitches" tabIndex={-1} className="w-full border-b border-slate-200/70 bg-slate-100/75 py-10 sm:py-14 lg:flex lg:min-h-[calc(100svh-4.5rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 flex max-w-2xl flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-orange-100 text-orange-700 shadow-sm"><Presentation className="size-7"/></span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Pitch Decks &amp; Videos</h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">Review the pitch materials shared with TRACE Angel X.</p>
        </div>
        {loading ? <Spinner /> : error ? (
          <div role="alert" className="flex items-center gap-3 text-sm">{error}<Button variant="secondary" onClick={refetch}>Retry</Button></div>
        ) : pitches.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/80 p-8 text-center sm:p-14">
            <span className="grid size-12 place-items-center rounded-2xl bg-orange-100 text-orange-600">
              <Presentation className="size-6" />
            </span>
            <div>
              {/* <p className="text-base font-semibold text-slate-900">My pitch</p> */}
              <p className="mt-1 text-sm text-slate-500">Upload a pitch presentation or video from My Profile → Edit Profile.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pitches.map(pitch => <PitchCard key={pitch._id} pitch={pitch} />)}
          </div>
        )}
      </div>
    </section>
  );
};
