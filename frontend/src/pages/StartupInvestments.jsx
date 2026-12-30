import { useState } from "react";
import toast from "react-hot-toast";
import { Handshake, Trophy, TrendingUp } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { getMyInvestmentSuccess, updateMyInvestmentSuccess } from "@/api/programme";
import { getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { Textarea } from "@/components/Textarea";
import { InvestmentOpportunities } from "./InvestmentOpportunities";
import { StartupIntroductions } from "./StartupIntroductions";

const InvestmentSuccess = () => {
  const { data, setData, loading, error, refetch } = useFetch(getMyInvestmentSuccess);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const story = data?.data;
  const removing = dialog === "remove";

  const save = async event => {
    event.preventDefault();
    const summary = new FormData(event.currentTarget).get("summary") || "";
    setSaving(true);
    try {
      setData(await updateMyInvestmentSuccess(!removing, summary));
      setDialog(null);
      toast.success(removing ? "Success story removed" : "Investment marked as secured");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update your success story"));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
    {error}<Button variant="secondary" onClick={refetch}>Retry</Button>
  </div>;

  return (
    <>
      {story ? (
        <section className="flex flex-wrap items-start gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 sm:p-6">
          <span className="grid size-12 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100"><Trophy className="size-6" /></span>
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Success Story</p>
            <h2 className="mt-1 text-xl font-bold text-emerald-950">Investment secured</h2>
            {story.summary && <p className="mt-2 text-sm whitespace-pre-wrap text-slate-700">{story.summary}</p>}
            <p className="mt-2 text-xs text-emerald-800">Reported by your startup on {formatDate(story.reported_at)}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setDialog("edit")}>Edit story</Button>
            <Button size="sm" variant="ghost" onClick={() => setDialog("remove")}>Remove</Button>
          </div>
        </section>
      ) : (
        <section className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-primary-100/90 bg-white p-5 shadow-xs transition hover:border-primary-200 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="relative z-10 flex items-start gap-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100"><Trophy className="size-5" /></span>
            <div><p className="font-bold text-primary-950">Funding milestone</p><p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">Secured an investment? Share the milestone with TRACE and keep your programme record up to date.</p></div>
          </div>
          <Button size="lg" disabled={loading} onClick={() => setDialog("add")} className="relative z-10 shrink-0 rounded-full px-6"><Trophy className="size-4" /> Mark investment secured</Button>
          <svg
            aria-hidden="true"
            viewBox="0 0 180 72"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 right-0 h-20 w-48 text-primary-100/70"
          >
            <path
              fill="currentColor"
              d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
            />
          </svg>
        </section>
      )}
      <Modal open={Boolean(dialog)} onClose={() => !saving && setDialog(null)}
        title={removing ? "Remove success story?" : story ? "Edit success story" : "Mark investment secured"}
        description={removing ? "This removes your startup’s report. TRACE investment records stay unchanged." :
          "Confirm that your startup secured investment. Your story is visible to your startup and TRACE administrators."}>
        <form onSubmit={save} className="space-y-4">
          {!removing && <Textarea name="summary" label="Success story (optional)" maxLength={1000}
            defaultValue={story?.summary || ""} placeholder="What will this investment help your team achieve?" />}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="submit" variant={removing ? "danger" : "primary"} loading={saving}>
              {removing ? "Remove story" : story ? "Save changes" : "Confirm investment secured"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export const StartupInvestments = () => (
  <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <header className="relative overflow-hidden rounded-3xl border border-primary-800 bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 px-6 py-7 text-white shadow-lg sm:px-8 sm:py-9">
          <div aria-hidden="true" className="absolute -right-12 -top-24 size-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative max-w-2xl border-l-4 border-primary-300 pl-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Investment Overview</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-primary-100 sm:text-base">Track Angel conversations, manage introductions, and share your funding milestones in one place.</p>
          </div>
    </header>

    <section id="opportunities" tabIndex={-1} className="scroll-mt-24 overflow-hidden rounded-2xl border border-primary-100/90 bg-white shadow-xs">
      <div className="relative flex flex-col gap-4 overflow-hidden border-b border-primary-100/80 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="relative z-10 flex items-start gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100"><TrendingUp className="size-5" /></span>
          <div><h2 className="text-lg font-extrabold tracking-tight text-primary-950">Investment activity</h2><p className="mt-0.5 text-sm text-slate-600">Record meetings and follow-ups with Angels introduced by TRACE.</p></div>
        </div>
        <div className="relative z-10 hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:flex"><span className="size-2 rounded-full bg-emerald-500" /> Private to your startup and TRACE</div>
        <svg
          aria-hidden="true"
          viewBox="0 0 180 72"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 right-0 h-16 w-44 text-primary-100/70"
        >
          <path
            fill="currentColor"
            d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
          />
        </svg>
      </div>
      <div className="space-y-5 p-4 sm:p-6">
        <InvestmentSuccess />
        <InvestmentOpportunities />
      </div>
    </section>

    <section id="introductions" tabIndex={-1} className="scroll-mt-24 overflow-hidden rounded-2xl border border-primary-100/90 bg-white shadow-xs">
      <div className="relative flex items-start gap-3.5 overflow-hidden border-b border-primary-100/80 bg-white px-5 py-5 sm:px-6">
        <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100"><Handshake className="size-5" /></span>
        <div className="relative z-10"><h2 className="text-lg font-extrabold tracking-tight text-primary-950">Angel introductions</h2><p className="mt-0.5 text-sm text-slate-600">Review investor interest and choose whether TRACE should make an introduction.</p></div>
        <svg
          aria-hidden="true"
          viewBox="0 0 180 72"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 right-0 h-16 w-44 text-primary-100/70"
        >
          <path
            fill="currentColor"
            d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
          />
        </svg>
      </div>
      <div className="p-4 sm:p-6"><StartupIntroductions /></div>
    </section>
  </div>
);
