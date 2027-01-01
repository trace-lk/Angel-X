import { NavLink } from "react-router-dom";
import { LogOut, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/store/authStore";
export const Sidebar = ({ items, roleLabel, mobileOpen, onCloseMobile }) => {
    const logout = useAuthStore((s) => s.logout);
    const content = (<div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="TRACE Angel X" className="h-9 w-auto object-contain" />
          {roleLabel && (
            <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary-700 uppercase">
              {roleLabel}
            </span>
          )}
        </div>
        <button onClick={onCloseMobile} className="text-slate-400 hover:text-slate-600 lg:hidden" aria-label="Close menu">
          <X className="size-5"/>
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 scrollbar-thin">
        {items.map((item) => (<NavLink key={item.path} to={item.path} end={item.end} onClick={onCloseMobile} className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors", isActive ? "bg-primary-50 text-primary-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900")}>
            <item.icon className="size-[18px] shrink-0"/>
            {item.label}
          </NavLink>))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-danger-600">
          <LogOut className="size-[18px]"/>
          Logout
        </button>
      </div>
    </div>);
    return (<>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-100 bg-white lg:block">{content}</aside>

      {mobileOpen && (<div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={onCloseMobile}/>
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{content}</aside>
        </div>)}
    </>);
};
