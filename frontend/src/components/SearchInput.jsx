import { Search } from "lucide-react";
import { Input } from "@/components/Input";
export const SearchInput = ({ value, onChange, placeholder = "Search...", className }) => (<Input icon={<Search className="size-4"/>} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={className}/>);
