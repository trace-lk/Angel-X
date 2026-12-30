import { useRef, useState } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/cn";
export const FileUpload = ({ label, hint, accept, onChange, value }) => {
    const inputRef = useRef(null);
    const [dragOver, setDragOver] = useState(false);
    const handleFiles = (files) => {
        if (files && files[0])
            onChange(files[0]);
    };
    const handleChange = (e) => {
        handleFiles(e.target.files);
        e.target.value = "";
    };
    return (<div className="w-full">
      {label && <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <div role="button" tabIndex={0} aria-label={label || "Upload file"} onKeyDown={(e) => {
            if (e.target === e.currentTarget && ["Enter", " "].includes(e.key)) {
                e.preventDefault();
                inputRef.current?.click();
            }
        }} onClick={() => inputRef.current?.click()} onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
        }} onDragLeave={() => setDragOver(false)} onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
        }} className={cn("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors", dragOver ? "border-primary-400 bg-primary-50" : "border-slate-200 hover:border-primary-300 hover:bg-slate-50")}>
        {value ? (<div className="flex w-full min-w-0 items-center justify-center gap-2 text-sm text-slate-700">
            <FileText className="size-4 text-primary-600"/>
            <span className="max-w-[220px] truncate">{value.name}</span>
            <button aria-label="Remove file" type="button" onClick={(e) => {
                e.stopPropagation();
                onChange(null);
                if (inputRef.current)
                    inputRef.current.value = "";
            }} className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600">
              <X className="size-3.5"/>
            </button>
          </div>) : (<>
            <UploadCloud className="size-6 text-slate-400"/>
            <p className="text-sm text-slate-600">
              <span className="font-medium text-primary-700">Click to upload</span> or drag and drop
            </p>
          </>)}
        <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleChange}/>
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>);
};
