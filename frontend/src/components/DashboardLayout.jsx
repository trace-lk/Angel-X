import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, Menu, Settings, User, X } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { NotificationBell } from "@/components/NotificationBell";
import { PublicFooter } from "@/components/PublicFooter";
import { ProtectedImage } from "@/components/ProtectedImage";
import { getMyProfile } from "@/api/profile";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/cn";

const ProfileAvatar = ({ user, profileImage, className = "size-9" }) => (
  <span className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-gradient-to-br from-primary-600 to-primary-800 font-bold text-white", className)}>
    {user?.email?.charAt(0).toUpperCase() || <User className="size-4"/>}
    {profileImage && <ProtectedImage
      src={profileImage}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 size-full rounded-full bg-white object-cover"
    />}
  </span>
);

export const DashboardLayout = ({ navItems, roleLabel, basePath, title }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [investmentMenuOpen, setInvestmentMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const hasProfile = basePath === "/startup" || basePath === "/investor";
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    if (!hasProfile || !user?.id) {
      return undefined;
    }
    let cancelled = false;
    const loadProfile = () => {
      getMyProfile()
        .then((response) => { if (!cancelled) setProfile(response.data); })
        .catch(() => {});
    };
    loadProfile();
    const handleProfileUpdated = (event) => {
      if (event?.detail) {
        setProfile(event.detail);
      } else {
        loadProfile();
      }
    };
    window.addEventListener("profile-updated", handleProfileUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("profile-updated", handleProfileUpdated);
    };
  }, [hasProfile, user?.id]);
  const profileImage = basePath === "/startup" ? profile?.logo_url : profile?.profile_photo_url;
  const isHome = hasProfile && (location.pathname === basePath || location.pathname === basePath + "/");
  useLayoutEffect(() => {
    if (!hasProfile) return;
    const section = location.hash && document.getElementById(location.hash.slice(1));
    if (!section) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    // Keep a deep link in view as data above it loads, until the member interacts.
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    const observer = new ResizeObserver(() => section.scrollIntoView({ behavior }));
    const events = ["wheel", "pointerdown", "keydown", "touchstart"];
    const stop = () => {
      observer.disconnect();
      events.forEach(event => window.removeEventListener(event, stop));
    };
    section.focus({ preventScroll: true });
    observer.observe(section.closest("main"));
    events.forEach(event => window.addEventListener(event, stop, { passive: true }));
    return stop;
  }, [hasProfile, location]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (basePath === "/admin") {
    return (
      <div className="flex min-h-screen bg-slate-50 text-slate-900">
        <Sidebar
          items={navItems}
          roleLabel={roleLabel}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </button>
              {title && (
                <h1 className="text-base font-semibold text-slate-900">
                  {title}
                </h1>
              )}
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell basePath={basePath} isDark={false} />
              <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="max-w-[160px] truncate text-sm font-medium text-slate-800">
                    {user?.email}
                  </p>
                  <p className="text-[11px] text-slate-400">{roleLabel}</p>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="member-portal flex min-h-screen flex-col bg-[#f6f6fa] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/40 text-white backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <Link to={basePath} aria-label="Angel X home">
              <img src="/logo.png" alt="TRACE Angel X" className="h-12 w-auto object-contain sm:h-14" />
            </Link>
            <span className="hidden border-l border-white/25 pl-3 text-xs font-semibold text-white/80 sm:inline lg:hidden xl:inline">{roleLabel}</span>
          </div>
          <div className="flex h-full items-center gap-2 sm:gap-5">
            <nav aria-label="Main" className="hidden h-full items-center gap-7 lg:flex">
              {navItems.map(({ path, label, end, children }) => children ? (
                <div key={path} className="relative flex h-full items-center gap-1">
                  <button type="button" aria-label={`${label} menu`} aria-expanded={investmentMenuOpen} onClick={() => setInvestmentMenuOpen(open => !open)} className={cn("inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium transition-colors", children.some(child => location.pathname === child.path) ? "text-white" : "text-white/90 hover:text-white")}>
                    {label}<ChevronDown className={cn("size-3.5 transition-transform", investmentMenuOpen && "rotate-180")}/>
                  </button>
                  {investmentMenuOpen && <div className="absolute right-0 top-full z-50 min-w-52 rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl">
                    {children.map(child => <NavLink key={child.path} to={child.path} end={child.end} onClick={() => setInvestmentMenuOpen(false)} className={({ isActive }) => cn("block rounded-lg px-3 py-2.5 text-sm transition-colors", isActive ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-700 hover:bg-slate-50")}>{child.label}</NavLink>)}
                  </div>}
                </div>
              ) : (
                <NavLink key={path} to={path} end={end}
                  className={({ isActive }) => cn(
                    "whitespace-nowrap text-sm font-medium transition-colors",
                    isActive ? "text-white" : "text-white/90 hover:text-white"
                  )}>
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="hidden h-5 w-px bg-white/20 lg:block" aria-hidden="true" />
            {/* Notification Bell & Compact Profile Avatar */}
            <div className="flex items-center gap-2.5 shrink-0">
              <NotificationBell basePath={basePath} isDark />

              {/* Small Circular Profile Avatar Button */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="rounded-full shadow-xs transition-transform hover:scale-105 focus:outline-hidden ring-2 ring-transparent hover:ring-primary-400/50"
                  aria-label="User profile menu"
                  title={user?.email || "User profile"}
                >
                  <ProfileAvatar user={user} profileImage={profileImage}/>
                </button>

                {/* Profile Dropdown Menu */}
                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl ring-1 ring-black/5 z-50 animate-in fade-in zoom-in-95 duration-100 text-slate-900">
                    {/* User Profile Header Card */}
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 border border-slate-100">
                      <ProfileAvatar user={user} profileImage={profileImage} className="size-11 text-base shadow-sm"/>
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {user?.email}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-800">
                            {roleLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Approved
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Links */}
                    <div className="mt-2 space-y-0.5">
                      {hasProfile && (
                        <Link
                          to={`${basePath}/profile`}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 transition-colors hover:bg-primary-50 hover:text-primary-800"
                        >
                          <User className="size-4 text-primary-600" />
                          <span>My profile</span>
                        </Link>
                      )}
                      <Link
                        to={`${basePath}/settings`}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                      >
                        <Settings className="size-4 text-slate-500" />
                        <span>Account Settings</span>
                      </Link>
                    </div>

                    {/* Logout Button */}
                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-danger-600 transition-colors hover:bg-danger-50"
                      >
                        <LogOut className="size-4" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex size-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 lg:hidden"
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-slate-950/95 text-white shadow-2xl">
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-2">
                <img
                  src="/logo.png"
                  alt="TRACE Angel X"
                  className="h-10 w-auto object-contain"
                />
                {roleLabel && (
                  <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-white/80">
                    {roleLabel}
                  </span>
                )}
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="text-white/60 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {hasProfile && (
                <NavLink
                  to={`${basePath}/profile`}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-white/10 font-semibold text-white"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    )
                  }
                >
                  <User className="size-4 shrink-0 text-primary-600" />
                  My profile
                </NavLink>
              )}
              {navItems?.map((item) => (
                <div key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary-50 text-primary-800 font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )
                  }
                >
                  <item.icon className="size-4 shrink-0 text-primary-600" />
                  {item.label}
                </NavLink>
                {item.children && <div className="ml-6 mt-1 space-y-1 border-l border-white/15 pl-3">
                  {item.children.map(child => <NavLink key={child.path} to={child.path} end={child.end} onClick={() => setMobileOpen(false)} className={({ isActive }) => cn("flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors", isActive ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/10 hover:text-white")}><child.icon className="size-3.5 shrink-0"/>{child.label}</NavLink>)}
                </div>}
                </div>
              ))}
            </nav>

            <div className="border-t border-white/10 p-4">
              <div className="mb-3 flex items-center gap-2 px-1">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary-700 text-xs font-bold text-white">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-xs font-semibold text-white">
                    {user?.email}
                  </p>
                  <p className="text-[10px] text-white/50">{roleLabel}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:border-danger-400/40 hover:bg-danger-500/10 hover:text-danger-300"
              >
                <LogOut className="size-3.5" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className={isHome ? "relative z-10 -mt-20 w-full flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8"}>
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
};
