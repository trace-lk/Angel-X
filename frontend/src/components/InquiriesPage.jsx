import { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ChevronDown, FileSearch, Inbox, Layers,
  MessageSquare, Paperclip, Pencil, RotateCcw, Send, Sparkles, Users,
} from "lucide-react";
import { Input } from "./Input";
import { Select } from "./Select";
import { Textarea } from "./Textarea";
import { FileUpload } from "./FileUpload";
import { Button } from "./Button";
import { StatusBadge } from "./Badge";
import { Spinner } from "./Spinner";
import { createInquiry, getMyInquiries, getSharedInquiries, respondAsInvestorToInquiry } from "@/api/inquiries";
import { useAuthStore } from "@/store/authStore";
import { useFetch } from "@/hooks/useFetch";
import { getErrorMessage } from "@/lib/api";
import { formatDate, formatLabel } from "@/lib/format";

const categories = [
  { label: "Startup", value: "STARTUP" },
  { label: "Investment", value: "INVESTMENT" },
  { label: "Angel", value: "INVESTOR" },
  { label: "Find Partner", value: "FIND_PARTNER" },
  { label: "Angel X Program", value: "ANGEL_X" },
  { label: "Event", value: "EVENT" },
  { label: "Technical", value: "TECHNICAL" },
  { label: "Other", value: "OTHER" },
];

export const InquiriesPage = () => {
  const user = useAuthStore((s) => s.user);
  const isInvestor = user?.role === "INVESTOR";
  const history = useFetch(getMyInquiries);
  const shared = useFetch(() => (isInvestor ? getSharedInquiries() : Promise.resolve({ data: [] })), [isInvestor]);
  const formRef = useRef(null);
  const [category, setCategory] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [investorReplyId, setInvestorReplyId] = useState(null);
  const [investorReplyText, setInvestorReplyText] = useState("");
  const [sendingInvestorReply, setSendingInvestorReply] = useState(false);

  const inquiries = history.data?.data || [];
  const sharedInquiries = shared.data?.data || [];
  const answeredCount = inquiries.filter(i => i.responses?.length > 0 || i.investor_responses?.length > 0 || i.status === "RESOLVED" || i.status === "CLOSED").length;

  const handleInvestorRespond = async (inquiryId) => {
    const message = investorReplyText.trim();
    if (!message) return toast.error("Please enter your response");
    setSendingInvestorReply(true);
    try {
      await respondAsInvestorToInquiry(inquiryId, message);
      toast.success("Your response was sent to the startup and TRACE");
      setInvestorReplyId(null);
      setInvestorReplyText("");
      shared.refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send response"));
    } finally {
      setSendingInvestorReply(false);
    }
  };

  const handleClear = () => {
    formRef.current?.reset();
    setCategory("");
    setAttachment(null);
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (!category) return toast.error("Please choose an inquiry topic");
    const form = event.currentTarget;
    const payload = new FormData(form);
    payload.set("category", category);
    for (const field of ["subject", "message"]) {
      const value = (payload.get(field) || "").toString().trim();
      if (!value) return toast.error("Subject and message are required");
      payload.set(field, value);
    }
    if (attachment) payload.append("attachment", attachment);
    setSubmitting(true);
    try {
      await createInquiry(payload);
      toast.success("Your inquiry has been sent to TRACE");
      form.reset();
      setCategory("");
      setAttachment(null);
      history.refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to submit inquiry"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="inquiries"
      tabIndex={-1}
      className="w-full border-t border-slate-200/70 bg-[#f4f1f8] py-12 sm:py-16 lg:flex lg:min-h-[calc(100svh-4.5rem)] lg:flex-col lg:justify-center"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Prominent Section Heading */}
        <div className="mx-auto mb-9 max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Inquiries &amp; Support
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Questions about events, startups, or the programme? Send a message to our team.
          </p>
        </div>

        {/* Two-Card Layout matching reference design with Angel X palette */}
        <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-7">
          {/* Left Card: Inquiry Composer */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex min-w-0 flex-col justify-between rounded-3xl border border-primary-100/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7"
          >
            <div className="space-y-5">
              {/* Topic */}
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                  <Layers className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Select
                    label="Choose a topic"
                    name="category"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Select a topic..."
                    options={categories}
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                  <Pencil className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Input
                    label="Subject"
                    name="subject"
                    required
                    placeholder="Summarize what you need help with"
                  />
                </div>
              </div>

              {/* Message */}
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                  <MessageSquare className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Textarea
                    label="Message"
                    name="message"
                    required
                    rows={4}
                    placeholder="Share context, links, or details so the TRACE Angel X team can assist you faster."
                  />
                </div>
              </div>

              {/* Attachment */}
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                  <Paperclip className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <FileUpload
                    label="Attachment (optional)"
                    value={attachment}
                    onChange={setAttachment}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={handleClear}
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
              >
                <RotateCcw className="size-4" />
                Clear
              </button>
              <Button type="submit" loading={submitting} className="h-10 rounded-xl px-6">
                <Send className="size-4" /> Submit Inquiry
              </Button>
            </div>
          </form>

          {/* Right Card: Inquiry History */}
          <aside className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-primary-100/90 bg-white shadow-sm lg:col-span-5">
            {/* Tinted Header Band */}
            <div className="flex items-center justify-between gap-3 border-b border-primary-100/80 bg-primary-50/75 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-white text-primary-700 shadow-2xs ring-1 ring-primary-100">
                  <Inbox className="size-4" />
                </span>
                <h3 className="text-base font-bold tracking-tight text-primary-950">
                  Inquiry History
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {answeredCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                    <Sparkles className="size-3" />
                    {answeredCount}
                  </span>
                )}
                <span className="grid size-7 place-items-center rounded-full bg-white text-xs font-bold text-primary-700 shadow-2xs ring-1 ring-primary-200/80">
                  {inquiries.length}
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="relative z-10 flex flex-1 flex-col p-5 sm:p-6">
              {history.loading ? (
                <div className="flex flex-1 items-center justify-center py-12">
                  <Spinner />
                </div>
              ) : history.error ? (
                <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm text-danger-700">
                  {history.error}
                </p>
              ) : !inquiries.length ? (
                <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
                  <span className="grid size-16 place-items-center rounded-2xl bg-primary-50 text-primary-600 ring-1 ring-primary-100">
                    <FileSearch className="size-7" />
                  </span>
                  <p className="mt-4 text-sm font-bold text-slate-900">No inquiries yet</p>
                  <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-slate-500">
                    Your submitted questions and responses from the TRACE team will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="scrollbar-thin max-h-[26rem] space-y-3 overflow-y-auto pr-1">
                    {inquiries.map(inquiry => (
                      <details
                        key={inquiry._id}
                        className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-primary-200"
                      >
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-700">
                                {formatLabel(inquiry.category)}
                              </span>
                              <span className="text-[11px] font-medium text-slate-400">
                                {formatDate(inquiry.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-slate-900 group-open:text-primary-800">
                              {inquiry.subject}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                            <StatusBadge status={inquiry.status} />
                            <ChevronDown className="size-4 text-slate-400 transition-transform group-open:rotate-180" />
                          </div>
                        </summary>

                        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                          <p className="rounded-xl bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">
                            {inquiry.message}
                          </p>
                          {inquiry.status === "REJECTED" && inquiry.rejection_feedback && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                              <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                                TRACE Training Feedback
                              </p>
                              <p className="mt-1 text-sm whitespace-pre-wrap text-amber-950">
                                {inquiry.rejection_feedback}
                              </p>
                            </div>
                          )}
                          {inquiry.responses?.map((reply, index) => (
                            <div
                              key={reply._id || index}
                              className="rounded-xl border border-primary-100 bg-primary-50/70 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-primary-800">TRACE Team</span>
                                <span className="text-[11px] text-primary-600">
                                  {formatDate(reply.responded_at)}
                                </span>
                              </div>
                              <p className="mt-1 text-sm whitespace-pre-wrap text-slate-800">
                                {reply.message}
                              </p>
                            </div>
                          ))}
                          {inquiry.investor_responses?.map((reply, index) => (
                            <div
                              key={reply._id || index}
                              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-emerald-800">
                                  {reply.investor_name || "Angel Investor"}
                                </span>
                                <span className="text-[11px] text-emerald-700">
                                  {formatDate(reply.responded_at)}
                                </span>
                              </div>
                              <p className="mt-1 text-sm whitespace-pre-wrap text-slate-800">
                                {reply.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>

                  {/* Subtle bottom accent matching reference */}
                  <div className="mt-auto flex flex-col items-center justify-center pb-2 pt-8 opacity-75">
                    <span className="grid size-14 place-items-center rounded-2xl bg-primary-50 text-primary-500 ring-1 ring-primary-100">
                      <FileSearch className="size-6" />
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Subtle decorative wave at bottom */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 72"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full text-primary-100/65"
            >
              <path
                fill="currentColor"
                d="M0,36 C80,68 140,8 220,34 C300,60 350,24 400,40 L400,72 L0,72 Z"
              />
            </svg>
          </aside>
        </div>

        {isInvestor && (
          <div className="mt-8 rounded-3xl border border-primary-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                  <Users className="size-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-950">Startup Inquiries Shared by TRACE</h3>
                  <p className="text-xs text-slate-500">Respond to express interest — your message goes directly to the startup and TRACE.</p>
                </div>
              </div>
              <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-800">
                {sharedInquiries.length} shared
              </span>
            </div>

            {shared.loading ? (
              <div className="py-8"><Spinner /></div>
            ) : !sharedInquiries.length ? (
              <p className="py-8 text-center text-sm text-slate-500">No startup inquiries have been shared with the Angel network yet.</p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {sharedInquiries.map((inq) => (
                  <div key={inq._id} className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary-700">
                          {formatLabel(inq.category)}
                        </span>
                        <span className="text-xs text-slate-400">{formatDate(inq.shared_at || inq.createdAt)}</span>
                      </div>
                      <h4 className="mt-2 font-bold text-slate-900">{inq.subject}</h4>
                      {inq.startup_name && (
                        <p className="mt-0.5 text-xs font-medium text-primary-700">
                          {inq.startup_name}{inq.startup_industry ? ` · ${inq.startup_industry}` : ""}
                        </p>
                      )}
                      <p className="mt-2.5 rounded-xl bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">{inq.message}</p>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      {investorReplyId === inq._id ? (
                        <div className="space-y-2.5">
                          <Textarea
                            label="Your response to startup & TRACE"
                            rows={3}
                            value={investorReplyText}
                            onChange={(e) => setInvestorReplyText(e.target.value)}
                            placeholder="Share how you can help or request an introduction..."
                          />
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="secondary" onClick={() => { setInvestorReplyId(null); setInvestorReplyText(""); }}>
                              Cancel
                            </Button>
                            <Button size="sm" loading={sendingInvestorReply} onClick={() => handleInvestorRespond(inq._id)}>
                              <Send className="size-3.5" /> Send Response
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => { setInvestorReplyId(inq._id); setInvestorReplyText(""); }}>
                          <Send className="size-3.5" /> Respond / Express Interest
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
