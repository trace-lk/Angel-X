import { lazy, Suspense, useEffect } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

const Landing = lazy(() => import("@/pages/Landing").then((module) => ({ default: module.Landing })));

export const AuthLayout = () => {
  const navigate = useNavigate();

  // Close modal when Escape key is pressed
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        navigate("/");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-900">
      {/* 1. Crisp Interactive Header (Always accessible at top) */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <PublicHeader />
      </div>

      {/* 2. Underlying Home Page (Rendered with blur effect) */}
      <div
        className="pointer-events-none fixed inset-0 select-none overflow-hidden pt-16 blur-[6px] filter brightness-90"
        aria-hidden="true"
      >
        <main>
          <Suspense fallback={null}><Landing /></Suspense>
        </main>
        <PublicFooter />
      </div>

      {/* 3. Dark Frosted Backdrop Overlay */}
      <div
        onClick={() => navigate("/")}
        className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition-opacity"
        aria-label="Close and return to Home"
      />

      {/* 4. Modal Dialog (Centered, scrollable for longer forms) */}
      <div
        className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto p-4 pt-20 pb-8 sm:p-6 sm:pt-24 sm:pb-12"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            navigate("/");
          }
        }}
      >
        <div className="relative my-auto flex w-full max-w-4xl justify-center">
          <div className="relative w-fit max-w-full">
            {/* Close 'X' Button that returns to Home */}
            <Link
              to="/"
              className="absolute top-3 right-3 z-50 flex size-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-md ring-1 ring-slate-200 transition-all hover:scale-105 hover:bg-slate-100 hover:text-slate-900 sm:-top-3.5 sm:-right-3.5 sm:shadow-xl"
              title="Close and return to Home"
              aria-label="Close and return to Home"
            >
              <X className="size-5" />
            </Link>

            <div className="animate-in fade-in zoom-in-95 duration-200">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
