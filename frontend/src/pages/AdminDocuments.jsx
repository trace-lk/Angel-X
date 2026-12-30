import { useEffect, useState } from "react";
import { Download, Eye, FileText, ClipboardCheck, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { Checkbox } from "@/components/Checkbox";
import { FileUpload } from "@/components/FileUpload";
import { getAllDocuments, uploadDocument } from "@/api/documents";
import { getAllInvestors } from "@/api/investors";
import { fileUrl } from "@/lib/api";
import { getErrorMessage } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { reviewDocument } from "@/api/documents";
import { formatDate } from "@/lib/format";
const categories = [
    { label: "All", value: "ALL" },
    { label: "NDA", value: "NDA" },
    { label: "MOU", value: "MOU" },
    { label: "Business Documents", value: "BUSINESS_PLAN" },
    { label: "Other", value: "OTHER" },
];
export const AdminDocuments = () => {
    const [documents, setDocuments] = useState([]);
    const [investors, setInvestors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState("ALL");
    const [uploadOpen, setUploadOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("NDA");
    const [file, setFile] = useState(null);
    const [recipients, setRecipients] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [reviewing, setReviewing] = useState(null);
    const [reviewStatus, setReviewStatus] = useState("UNDER_REVIEW");
    const [reviewNotes, setReviewNotes] = useState("");
    const [saving, setSaving] = useState(false);
    const load = () => getAllDocuments()
        .then((res) => setDocuments(res.data))
        .catch((error) => toast.error(getErrorMessage(error, "Failed to load documents")));
    useEffect(() => {
        load().finally(() => setLoading(false));
        getAllInvestors()
            .then((response) => setInvestors((response.data || []).filter((investor) => investor.user?.account_status === "APPROVED")))
            .catch((error) => toast.error(getErrorMessage(error, "Failed to load Angels")));
    }, []);
    const handleOpen = async (doc) => {
        try {
            await openFile(fileUrl(doc.file_url));
        } catch (error) {
            toast.error(getErrorMessage(error, "Unable to open document"));
        }
    };
    const handleDownload = async (doc) => {
        try {
            await downloadFile(fileUrl(doc.file_url), doc.file_name);
        } catch (error) {
            toast.error(getErrorMessage(error, "Unable to download document"));
        }
    };
    const handleReview = async () => {
        if (!reviewing) return;
        setSaving(true);
        try {
            await reviewDocument(reviewing._id, { status: reviewStatus, review_notes: reviewNotes });
            toast.success("Document review saved");
            setReviewing(null);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to review document"));
        } finally {
            setSaving(false);
        }
    };
    const handleUpload = async () => {
        if (!file) {
            toast.error("Choose an NDA or MOU to upload");
            return;
        }
        if (!recipients.length) {
            toast.error("Select at least one Angel");
            return;
        }
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("title", title || file.name);
            formData.append("category", category);
            formData.append("visible_to", recipients.join(","));
            await uploadDocument(formData);
            toast.success("Document uploaded and shared");
            setUploadOpen(false);
            setTitle("");
            setCategory("NDA");
            setFile(null);
            setRecipients([]);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to upload document"));
        } finally {
            setUploading(false);
        }
    };
    const filtered = tab === "ALL" ? documents : documents.filter((d) => d.category === tab);
    return (<div>
      <PageHeader
        title="Documents"
        subtitle="Manage NDA and MOU files. Select the Angels who can view and sign each document."
        action={<Button onClick={() => setUploadOpen(true)}><Upload className="size-4"/> Upload NDA / MOU</Button>}
      />

      <Tabs tabs={categories} value={tab} onChange={(v) => setTab(v)}/>

      <div className="mt-6">
        {loading ? (<PageLoader />) : filtered.length === 0 ? (<EmptyState icon={<FileText className="size-6"/>} title="No documents in this category"/>) : (<Table>
            <Thead>
              <Th>Document</Th>
              <Th>Category</Th>
              <Th>Owner</Th>
              <Th>Uploaded</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </Thead>
            <Tbody>
              {filtered.map((doc) => (<Tr key={doc._id}>
                  <Td className="max-w-[200px] truncate font-medium text-slate-800">{doc.title}</Td>
                  <Td>{doc.category.replace(/_/g, " ")}</Td>
                  <Td>{typeof doc.owner === "string" ? doc.owner : doc.owner.email}</Td>
                  <Td>{formatDate(doc.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={doc.status}/>
                  </Td>
                  <Td>
                    <div className="flex gap-2">
                      <button onClick={() => handleOpen(doc)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50">
                        <Eye className="size-3.5"/> View
                      </button>
                      <button onClick={() => handleDownload(doc)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100">
                        <Download className="size-3.5"/> Download
                      </button>
                      {["NDA", "MOU"].includes(doc.category) && (
                        <button onClick={() => {
                          setReviewing(doc);
                          setReviewStatus(doc.status === "VERIFIED" ? "VERIFIED" : "UNDER_REVIEW");
                          setReviewNotes(doc.review_notes || "");
                        }} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-warning-700 hover:bg-warning-50">
                          <ClipboardCheck className="size-3.5"/> Review
                        </button>
                      )}
                    </div>
                  </Td>
                </Tr>))}
            </Tbody>
          </Table>)}
      </div>
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload NDA or MOU" footer={<>
        <Button variant="secondary" onClick={() => setUploadOpen(false)}>Cancel</Button>
        <Button onClick={handleUpload} loading={uploading}>Upload and Share</Button>
      </>}>
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Angel NDA"/>
          <Select label="Document type" value={category} onChange={(event) => setCategory(event.target.value)} options={[
            { label: "NDA", value: "NDA" },
            { label: "MOU", value: "MOU" },
          ]}/>
          <FileUpload label="NDA / MOU file" value={file} onChange={setFile}/>
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Share with Angels</p>
            {investors.length === 0 ? <p className="text-sm text-slate-500">No approved Angels found.</p> : investors.map((investor) => {
                const userId = investor.user?._id;
                if (!userId) return null;
                const label = [investor.full_name, investor.organization, investor.user?.email].filter(Boolean).join(" · ");
                return <Checkbox
                  key={userId}
                  label={label}
                  checked={recipients.includes(userId)}
                  onChange={(event) => setRecipients((current) => event.target.checked
                    ? [...new Set([...current, userId])]
                    : current.filter((id) => id !== userId))}
                />;
            })}
          </div>
          <p className="text-xs text-slate-500">Selected Angels can view and sign this document online. Other members cannot access it.</p>
        </div>
      </Modal>
      <Modal open={Boolean(reviewing)} onClose={() => setReviewing(null)} title="Review Confidential Document" footer={<>
        <button type="button" onClick={() => setReviewing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
        <button type="button" onClick={handleReview} disabled={saving} className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? "Saving..." : "Save Review"}</button>
      </>}>
        <div className="space-y-4">
          <Select label="Review Status" value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)} options={[
            { label: "Under Review", value: "UNDER_REVIEW" },
            { label: "Verified", value: "VERIFIED" },
            { label: "Resubmission Required", value: "RESUBMISSION_REQUIRED" },
            { label: "Rejected", value: "REJECTED" },
          ]}/>
          <Textarea label="Review Notes" value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)}/>
        </div>
      </Modal>
    </div>);
};
