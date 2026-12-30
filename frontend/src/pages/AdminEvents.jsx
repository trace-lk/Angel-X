import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { Checkbox } from "@/components/Checkbox";
import { ProtectedImage } from "@/components/ProtectedImage";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatDate } from "@/lib/format";
import { getEventImage } from "@/lib/eventImage";
import { getErrorMessage } from "@/lib/api";
import {
  cancelEvent,
  completeEvent,
  createEvent,
  getEvents,
  notifyEventParticipants,
  updateEvent,
} from "@/api/events";
import { getAdminCohorts } from "@/api/cohorts";

const eventTypes = [
  { label: "Kickoff", value: "KICKOFF" },
  { label: "Capacity Building", value: "CAPACITY_BUILDING" },
  { label: "Mini Pitch", value: "MINI_PITCH" },
  { label: "Angel Session", value: "INVESTOR_SESSION" },
  { label: "Startup Session", value: "STARTUP_SESSION" },
  { label: "Angels Meetup", value: "ANGELS_MEETUP" },
  { label: "Closed Door Pitch", value: "CLOSED_DOOR_PITCH" },
  { label: "Negotiation", value: "NEGOTIATION" },
  { label: "Other", value: "OTHER" },
];

const emptyForm = {
  event_name: "",
  event_type: "OTHER",
  event_date: "",
  start_time: "",
  end_time: "",
  venue: "",
  address: "",
  meeting_link: "",
  speaker: "",
  description: "",
  full_description: "",
  agenda: "",
  highlights: "",
  cohort: "",
  target_audience: ["STARTUP", "INVESTOR"],
  public_listing: false,
  image: null,
  image_url: "",
};

export const AdminEvents = () => {
  const [events, setEvents] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    Promise.all([getEvents(), getAdminCohorts()])
      .then(([eventsRes, cohortsRes]) => {
        setEvents(eventsRes.data);
        setCohorts(cohortsRes.data);
      })
      .catch((error) => toast.error(getErrorMessage(error, "Failed to load events")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setPreviewUrl("");
    setModalOpen(true);
  };

  const openEdit = (event) => {
    setEditing(event);
    const img = event.image_url || event.photos?.[0] || "";
    setPreviewUrl(img);
    setForm({
      event_name: event.event_name,
      event_type: event.event_type || "OTHER",
      event_date: event.event_date ? event.event_date.slice(0, 10) : "",
      start_time: event.start_time || "",
      end_time: event.end_time || "",
      venue: event.venue || "",
      address: event.address || "",
      meeting_link: event.meeting_link || "",
      speaker: event.speaker || "",
      description: event.description || "",
      full_description: event.full_description || "",
      agenda: (event.agenda || []).map((item) => item.time ? `${item.time} | ${item.title}` : item.title).join("\n"),
      highlights: (event.highlights || []).join("\n"),
      cohort:
        typeof event.cohort === "string"
          ? event.cohort
          : event.cohort?._id || "",
      target_audience: event.target_audience || ["STARTUP", "INVESTOR"],
      public_listing: Boolean(event.public_listing),
      image: null,
      image_url: img,
    });
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        toast.error("Image file must be under 15MB");
        return;
      }
      setForm((f) => ({ ...f, image: file }));
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setForm((f) => ({ ...f, image: null, image_url: "" }));
    setPreviewUrl("");
  };

  const toggleAudience = (role) =>
    setForm((f) => ({
      ...f,
      target_audience: f.target_audience.includes(role)
        ? f.target_audience.filter((r) => r !== role)
        : [...f.target_audience, role],
    }));

  const handleSave = async () => {
    if (!form.event_name) {
      toast.error("Event name is required");
      return;
    }
    setSaving(true);
    const agenda = form.agenda.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const separator = line.indexOf("|");
      return separator < 0
        ? { time: "", title: line }
        : { time: line.slice(0, separator).trim(), title: line.slice(separator + 1).trim() };
    });
    const highlights = form.highlights.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    try {
      if (form.image instanceof File) {
        const formData = new FormData();
        formData.append("image", form.image);
        formData.append("event_name", form.event_name);
        formData.append("event_type", form.event_type);
        if (form.event_date) formData.append("event_date", form.event_date);
        if (form.start_time) formData.append("start_time", form.start_time);
        if (form.end_time) formData.append("end_time", form.end_time);
        if (form.venue) formData.append("venue", form.venue);
        formData.append("address", form.address);
        if (form.meeting_link) formData.append("meeting_link", form.meeting_link);
        if (form.speaker) formData.append("speaker", form.speaker);
        if (form.description) formData.append("description", form.description);
        formData.append("full_description", form.full_description);
        formData.append("agenda", JSON.stringify(agenda));
        formData.append("highlights", JSON.stringify(highlights));
        if (form.cohort) formData.append("cohort", form.cohort);
        formData.append("target_audience", JSON.stringify(form.target_audience));
        formData.append("public_listing", String(form.public_listing));

        if (editing) {
          await updateEvent(editing._id, formData);
          toast.success("Event updated with photo");
        } else {
          await createEvent(formData);
          toast.success("Event created with photo");
        }
      } else {
        const payload = {
          ...form,
          cohort: form.cohort || undefined,
          event_date: form.event_date || undefined,
          agenda,
          highlights,
        };
        delete payload.image;
        if (!payload.image_url) delete payload.image_url;
        if (editing) {
          await updateEvent(editing._id, payload);
          toast.success("Event updated");
        } else {
          await createEvent(payload);
          toast.success("Event created");
        }
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save event"));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await cancelEvent(id);
      toast.success("Event cancelled");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to cancel event"));
    }
  };

  const handleComplete = async (id) => {
    try {
      await completeEvent(id);
      toast.success("Event marked as completed");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update event"));
    }
  };

  const handleNotify = async (id) => {
    try {
      const res = await notifyEventParticipants(id);
      toast.success(res.message || "Participants notified");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to notify participants"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Create and manage TRACE Angel X sessions."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" /> Create Event
          </Button>
        }
      />

      {loading ? (
        <PageLoader />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-6" />}
          title="No events yet"
          action={<Button onClick={openCreate}>Create your first event</Button>}
        />
      ) : (
        <Table>
          <Thead>
            <Th>Cover</Th>
            <Th>Event</Th>
            <Th>Type</Th>
            <Th>Date</Th>
            <Th>Status</Th>
            <Th>Actions</Th>
          </Thead>
          <Tbody>
            {events.map((event) => {
              const coverImg = getEventImage(event);
              return (
                <Tr key={event._id}>
                  <Td>
                    <ProtectedImage
                        src={coverImg}
                        alt={event.event_name}
                        className="size-11 rounded-lg object-cover border border-slate-200 shadow-xs"
                      />
                  </Td>
                  <Td className="font-medium text-slate-800">
                    {event.event_name}
                  </Td>
                  <Td>{event.event_type?.replace(/_/g, " ")}</Td>
                  <Td>{formatDate(event.event_date)}</Td>
                  <Td>
                    <StatusBadge status={event.status} />
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => openEdit(event)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50"
                      >
                        <Pencil className="size-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleNotify(event._id)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        <Bell className="size-3.5" /> Notify
                      </button>
                      {event.status !== "COMPLETED" &&
                        event.status !== "CANCELLED" && (
                          <>
                            <button
                              onClick={() => handleComplete(event._id)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-success-700 hover:bg-success-50"
                            >
                              <CheckCircle2 className="size-3.5" /> Complete
                            </button>
                            <button
                              onClick={() => handleCancel(event._id)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-danger-600 hover:bg-danger-50"
                            >
                              <XCircle className="size-3.5" /> Cancel
                            </button>
                          </>
                        )}
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Event" : "Create Event"}
        size="lg"
      >
        <div className="space-y-4">
          {/* Event Cover Photo Field */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Event Cover Photo
            </label>

            {previewUrl ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <ProtectedImage
                  src={previewUrl}
                  alt="Event cover preview"
                  className="h-44 w-full object-cover"
                />
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-3">
                  <label className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-100 transition-colors">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageChange}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1 rounded-lg bg-danger-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-danger-700 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-6 transition-all hover:border-primary-500 hover:bg-primary-50/20">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                  <UploadCloud className="size-6" />
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-700">No event photo uploaded</p>
                <p className="text-xs text-slate-400">PNG, JPG, JPEG, WEBP up to 15MB</p>
                <label className="mt-3 cursor-pointer rounded-lg bg-primary-700 px-3 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-primary-800">
                  Upload Photo
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImageChange}/>
                </label>
              </div>
            )}
          </div>

          <Input
            label="Event Name"
            required
            value={form.event_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, event_name: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Event Type"
              value={form.event_type}
              onChange={(e) =>
                setForm((f) => ({ ...f, event_type: e.target.value }))
              }
              options={eventTypes}
            />
            <Select
              label="Cohort"
              value={form.cohort}
              onChange={(e) =>
                setForm((f) => ({ ...f, cohort: e.target.value }))
              }
              placeholder="No cohort"
              options={cohorts.map((c) => ({
                label: `${c.cohort_name} (${c.year})`,
                value: c._id,
              }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Date"
              type="date"
              value={form.event_date}
              onChange={(e) =>
                setForm((f) => ({ ...f, event_date: e.target.value }))
              }
            />
            <Input
              label="Start Time"
              type="time"
              value={form.start_time}
              onChange={(e) =>
                setForm((f) => ({ ...f, start_time: e.target.value }))
              }
            />
            <Input
              label="End Time"
              type="time"
              value={form.end_time}
              onChange={(e) =>
                setForm((f) => ({ ...f, end_time: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Venue"
              value={form.venue}
              onChange={(e) =>
                setForm((f) => ({ ...f, venue: e.target.value }))
              }
            />
            <Input
              label="Address"
              value={form.address}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: e.target.value }))
              }
            />
            <Input
              label="Meeting Link"
              value={form.meeting_link}
              onChange={(e) =>
                setForm((f) => ({ ...f, meeting_link: e.target.value }))
              }
              placeholder="https://"
            />
          </div>

          <Input
            label="Speaker"
            value={form.speaker}
            onChange={(e) =>
              setForm((f) => ({ ...f, speaker: e.target.value }))
            }
          />

          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
          />

          <Textarea
            label="Full Event Description"
            value={form.full_description}
            onChange={(e) =>
              setForm((f) => ({ ...f, full_description: e.target.value }))
            }
          />

          <Textarea
            label="Program / Agenda"
            value={form.agenda}
            onChange={(e) =>
              setForm((f) => ({ ...f, agenda: e.target.value }))
            }
            hint="One item per line. Use “time | activity” to include a time."
          />

          <Textarea
            label="Event Highlights"
            value={form.highlights}
            onChange={(e) =>
              setForm((f) => ({ ...f, highlights: e.target.value }))
            }
            hint="Enter one highlight per line."
          />

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">
              Target Audience
            </p>
            <div className="flex gap-5">
              <Checkbox
                label="Startups"
                checked={form.target_audience.includes("STARTUP")}
                onChange={() => toggleAudience("STARTUP")}
              />
              <Checkbox
                label="Angels"
                checked={form.target_audience.includes("INVESTOR")}
                onChange={() => toggleAudience("INVESTOR")}
              />
              <Checkbox
                label="Admin"
                checked={form.target_audience.includes("TRACE ADMIN")}
                onChange={() => toggleAudience("TRACE ADMIN")}
              />
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <Checkbox
              label="List this event publicly on the TRACE website"
              checked={form.public_listing}
              onChange={(e) => setForm((f) => ({ ...f, public_listing: e.target.checked }))}
            />
            <p className="mt-1 text-xs text-slate-500">Private programme sessions remain visible only to approved members in the selected audience.</p>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {editing ? "Save Changes" : "Create Event"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
