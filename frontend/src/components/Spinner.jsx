import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
export const Spinner = ({ className }) => (<Loader2 className={cn("size-5 animate-spin text-primary-600", className)}/>);
export const PageLoader = () => (<div className="flex h-64 w-full items-center justify-center">
    <Spinner className="size-8"/>
  </div>);
