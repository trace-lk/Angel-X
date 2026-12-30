import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Eye, FileVideo, FileText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { formatDate } from "@/lib/format";
import { fileUrl, getErrorMessage } from "@/lib/api";
import { openFile } from "@/lib/download";
import { getAllPitchSubmissions, reviewPitchSubmission } from "@/api/programme";

export const AdminPitchSubmissions = () => {
    const [pitches, setPitches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    const [status, setStatus] = useState("APPROVED");
    const [notes, setNotes] = useState("");
    const [saving, setSaving] = useState(false);
    const load = () => getAllPitchSubmissions()
        .then((response) => setPitches(response.data || []))
        .catch((error) => toast.error(getErrorMessage(error, "Failed to load pitch submissions")));
    useEffect(() => {
        load().finally(() => setLoading(false));
    }, []);
    const handleOpen = async (pitch) => {
        try {
            await openFile(fileUrl(pitch.file_url));
        } catch (error) {
            toast.error(getErrorMessage(error, "Unable to open pitch file"));
        }
    };
    const handleReview = async () => {
        if (!selected) return;
        setSaving(true);
        try {
            await reviewPitchSubmission(selected._id, { status, review_notes: notes });
            toast.success("Pitch review saved");
            setSelected(null);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to save pitch review"));
        } finally {
            setSaving(false);
        }
    };
    if (loading) return <PageLoader />;
    return <div>
      <PageHeader title="Pitch Submissions" subtitle="Review startup pitch decks and videos. Only the submitting startup and TRACE admins can view these files; share any Angel-requested video manually."/>
      {pitches.length === 0 ? <EmptyState icon={<FileText className="size-6"/>} title="No pitch submissions"/> : (
        <Table>
          <Thead><Th>Startup</Th><Th>Media</Th><Th>Pitch Type</Th><Th>File</Th><Th>Submitted</Th><Th>Status</Th><Th>Actions</Th></Thead>
          <Tbody>{pitches.map((pitch) => <Tr key={pitch._id}>
            <Td className="font-medium text-slate-800">{pitch.startup?.startup_name || "Unknown startup"}</Td>
            <Td>{pitch.media_type ? pitch.media_type.replace("PITCH_", "").replace(/_/g, " ") : "Legacy submission"}</Td>
            <Td>{pitch.pitch_type.replace(/_/g, " ")}</Td>
            <Td className="max-w-[200px] truncate">{pitch.file_name}</Td>
            <Td>{formatDate(pitch.createdAt)}</Td>
            <Td><StatusBadge status={pitch.status}/></Td>
            <Td><div className="flex gap-2">
              <button onClick={() => handleOpen(pitch)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary-700 hover:bg-primary-50"><Eye className="size-3.5"/> View</button>
              <Button variant="secondary" onClick={() => { setSelected(pitch); setStatus("APPROVED"); setNotes(pitch.review_notes || ""); }}><FileVideo className="size-4"/> Review</Button>
            </div></Td>
          </Tr>)}</Tbody>
        </Table>
      )}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Review Pitch Submission" footer={<>
        <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
        <Button onClick={handleReview} loading={saving}>Save Review</Button>
      </>}>
        <div className="space-y-4">
          <Select label="Decision" value={status} onChange={(event) => setStatus(event.target.value)} options={[
            { label: "Approved", value: "APPROVED" },
            { label: "Revision Required", value: "REVISION_REQUIRED" },
            { label: "Rejected", value: "REJECTED" },
          ]}/>
          <Textarea label="Review Notes" value={notes} onChange={(event) => setNotes(event.target.value)}/>
        </div>
      </Modal>
    </div>;
};
