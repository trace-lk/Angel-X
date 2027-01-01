import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Clock,
  MapPin,
  Video,
  User,
  Users,
  CheckCircle2,
  ExternalLink,
  FileText,
  X,
  Layers,
  LockKeyhole,
} from "lucide-react";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { formatDate, formatLabel } from "@/lib/format";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { fileUrl, getErrorMessage, SERVER_BASE_URL } from "@/lib/api";
import { openFile } from "@/lib/download";
import { ProtectedImage } from "@/components/ProtectedImage";
import { registerForEvent } from "@/api/events";
import { getEventImage } from "@/lib/eventImage";

export const EventDetailModal = ({
  event,
  open,
  onClose,
  onRegistered,
}) => {
  const [attendance, setAttendance] = useState({ eventId: event?._id, status: event?.attendece_status });
  const [isJoining, setIsJoining] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const openMaterial = async (url) => {
    const trimmed = String(url || "").trim();
    if (/^https?:\/\//i.test(trimmed) && !trimmed.startsWith(`${SERVER_BASE_URL}/uploads/`)) {
      window.open(trimmed, "_blank", "noopener,noreferrer");
      return;
    }
    if (!trimmed.startsWith("/uploads/") && !trimmed.startsWith(`${SERVER_BASE_URL}/uploads/`)) {
      toast.error("Invalid material URL");
      return;
    }
    try {
      await openFile(fileUrl(trimmed));
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to open session material"));
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || !event) return null;

  const attendeceStatus = attendance.eventId === event._id ? attendance.status : event.attendece_status;

  const imageUrl = getEventImage(event);
  const isOnline = Boolean(event.meeting_link || event.is_online);
  const hasAccess = event.has_access !== false;
  const isRegistered =
    attendeceStatus === "REGISTERED" || attendeceStatus === "ATTENDED";
  const canJoin =
    hasAccess && isOnline && (event.status === "UPCOMING" || event.status === "ONGOING");

  const normalizeUrl = (url) => {
    if (!url) return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleLaunchMeeting = async () => {
    setIsJoining(true);
    try {
      await registerForEvent(event._id);
      const newStatus = event.status === "ONGOING" ? "ATTENDED" : "REGISTERED";
      setAttendance({ eventId: event._id, status: newStatus });
      toast.success(
        event.status === "ONGOING"
          ? "Attendance recorded! Opening meeting..."
          : "Registered for event! Opening meeting..."
      );
      if (onRegistered) onRegistered(event._id);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to register for this event"));
      return;
    } finally {
      setIsJoining(false);
    }

    if (event.meeting_link) {
      window.open(normalizeUrl(event.meeting_link), "_blank", "noopener,noreferrer");
    }
  };

  const handleRegisterOnly = async () => {
    setIsRegistering(true);
    try {
      await registerForEvent(event._id);
      setAttendance({ eventId: event._id, status: "REGISTERED" });
      toast.success("Successfully registered for this session!");
      if (onRegistered) onRegistered(event._id);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to register for this event"));
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Box */}
      <div
        className="relative grid max-h-[80vh] w-full max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl my-auto z-10 animate-in fade-in zoom-in-95 duration-150 lg:grid-cols-[minmax(18rem,0.9fr)_minmax(0,1.1fr)]"
        role="dialog"
        aria-modal="true"
      >
        {/* Cover Photo Header */}
        {imageUrl ? (
          <div className="relative h-48 w-full overflow-hidden bg-slate-900 sm:h-56 lg:h-[min(70vh,36rem)]">
            <ProtectedImage
              src={imageUrl}
              alt={event.event_name}
              fallback="/event.jpeg"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-20 flex size-9 items-center justify-center rounded-full bg-slate-900/60 backdrop-blur-md text-white hover:bg-slate-900/90 transition-colors"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="rounded-full bg-white/95 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-950 shadow-sm">
                {formatLabel(event.event_type) !== "—" ? formatLabel(event.event_type) : "TRACE Session"}
              </span>
              <StatusBadge status={event.status} />
              {!hasAccess && <span className="grid size-8 place-items-center rounded-full bg-slate-950/70 text-white" title="No access to join" aria-label="No access to join"><LockKeyhole className="size-4" /></span>}
            </div>
            <div className="absolute bottom-4 left-5 right-5 z-10">
              <h2 className="text-xl sm:text-2xl font-black text-white leading-tight drop-shadow-sm">
                {event.event_name}
              </h2>
            </div>
          </div>
        ) : null}


        <div className="flex min-h-0 flex-col overflow-hidden">
        {!imageUrl && <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 p-5 sm:p-6">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full border border-primary-100 bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary-700">
                {formatLabel(event.event_type) !== "â€”" ? formatLabel(event.event_type) : "TRACE Session"}
              </span>
              <StatusBadge status={event.status} />
            </div>
            <h2 className="text-xl font-black leading-tight text-slate-900 sm:text-2xl">{event.event_name}</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>}
        {/* Modal Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Key Session Details Grid */}
          <div className="grid grid-cols-1 auto-rows-fr gap-3.5 sm:grid-cols-2">
            {/* Date & Time */}
            <div className="flex min-h-28 flex-col rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-primary-700 mb-1.5">
                <CalendarDays className="size-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Date & Time</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {formatDate(event.event_date, "EEEE, d MMMM yyyy")}
              </p>
              {(event.start_time || event.end_time) && (
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                  <Clock className="size-3.5 text-slate-400" />
                  {event.start_time} {event.end_time && `– ${event.end_time}`}
                </p>
              )}
            </div>

            {/* Venue / Meeting link */}
            <div className="flex min-h-28 flex-col rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-purple-700 mb-1.5">
                {isOnline ? <Video className="size-4" /> : <MapPin className="size-4" />}
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isOnline ? "Online Session" : "Location / Venue"}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {event.venue || (isOnline ? "Online Virtual Meeting" : "Venue to be announced")}
              </p>
              {isOnline && event.meeting_link && (
                <p className="text-xs text-purple-600 truncate mt-1 font-mono">
                  {event.meeting_link}
                </p>
              )}
            </div>

            {/* Speaker / Host */}
            {event.speaker && (
              <div className="flex min-h-28 flex-col rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-blue-700 mb-1.5">
                  <User className="size-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Speaker / Host</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{event.speaker}</p>
              </div>
            )}

            {/* Cohort (if linked) */}
            {event.cohort && (
              <div className="flex min-h-28 flex-col rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-emerald-700 mb-1.5">
                  <Layers className="size-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Cohort</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {typeof event.cohort === "string" ? event.cohort : event.cohort?.cohort_name}
                </p>
              </div>
            )}
          </div>

          {/* Description / Agenda */}
          {event.description && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Session Description
              </h4>
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {event.description}
              </div>
            </div>
          )}

          {/* Target Audience */}
          {Array.isArray(event.target_audience) && event.target_audience.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Users className="size-3.5" />
                Target Audience
              </h4>
              <div className="flex flex-wrap gap-2">
                {event.target_audience.map((aud) => (
                  <span
                    key={aud}
                    className="rounded-full bg-purple-50 text-purple-700 border border-purple-200/70 px-3 py-1 text-xs font-semibold"
                  >
                    {aud}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Materials / Resources */}
          {Array.isArray(event.materials) && event.materials.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <FileText className="size-3.5" />
                Session Materials
              </h4>
              <div className="space-y-2">
                {event.materials.map((mat, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => openMaterial(mat.url)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-slate-800 hover:border-primary-400 hover:bg-primary-50/40 transition-colors"
                  >
                    <span className="truncate">{mat.title || "Material Document"}</span>
                    <ExternalLink className="size-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Attendance Status Bar */}
          {hasAccess && <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <span className="text-xs font-medium text-slate-600">Your Registration:</span>
            {isRegistered ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                {attendeceStatus === "ATTENDED" ? "Attended Session" : "Registered for Session"}
              </span>
            ) : (
              <span className="text-xs font-semibold text-slate-500">Not registered yet</span>
            )}
          </div>}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
          {hasAccess && <a
            href={buildGoogleCalendarUrl(event)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex"
          >
            <Button variant="outline" size="sm">
              <CalendarDays className="size-3.5" />
              Add to Google Calendar
            </Button>
          </a>}

          <div className="flex items-center gap-2 ml-auto">
            {hasAccess && !isRegistered && !canJoin && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleRegisterOnly}
                loading={isRegistering}
              >
                Register for Event
              </Button>
            )}

            {canJoin && (
              <Button
                size="sm"
                onClick={handleLaunchMeeting}
                loading={isJoining}
                className="bg-gradient-to-r from-purple-600 to-primary-700 hover:from-purple-500 hover:to-primary-600 text-white font-bold shadow-md shadow-purple-600/20"
              >
                <ExternalLink className="size-3.5" />
                Join Video Session
              </Button>
            )}

            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

