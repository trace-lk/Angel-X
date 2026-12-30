import { cn } from "@/lib/cn";
export const Table = ({ children, className }) => (<div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className={cn("w-full min-w-[640px] text-left text-sm", className)}>{children}</table>
  </div>);
export const Thead = ({ children }) => (<thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
    <tr>{children}</tr>
  </thead>);
export const Th = ({ children, className }) => (<th className={cn("whitespace-nowrap px-4 py-3 font-semibold", className)}>{children}</th>);
export const Tbody = ({ children }) => (<tbody className="divide-y divide-slate-100">{children}</tbody>);
export const Tr = ({ children, className, onClick, }) => (<tr className={cn("hover:bg-slate-50/70", onClick && "cursor-pointer", className)} onClick={onClick}>
    {children}
  </tr>);
export const Td = ({ children, className }) => (<td className={cn("whitespace-nowrap px-4 py-3.5 text-slate-700", className)}>{children}</td>);
