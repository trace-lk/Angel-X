import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { PublicLayout } from "@/components/PublicLayout";
import { AuthLayout } from "@/components/AuthLayout";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ProtectedRoute, GuestRoute, StatusRoute } from "@/routes/ProtectedRoute";
import { startupNav, investorNav, adminNav } from "@/config/nav";
const lazyPage = (load, exportName) => lazy(() => load().then((module) => ({ default: module[exportName] })));
const Landing = lazyPage(() => import("@/pages/Landing"), "Landing");
const PublicEventDetail = lazyPage(() => import("@/pages/PublicEventDetail"), "PublicEventDetail");
const Login = lazyPage(() => import("@/pages/Login"), "Login");
const ForgotPassword = lazyPage(() => import("@/pages/ForgotPassword"), "ForgotPassword");
const ResetPassword = lazyPage(() => import("@/pages/ResetPassword"), "ResetPassword");
const StartupSignup = lazyPage(() => import("@/pages/StartupSignup"), "StartupSignup");
const InvestorSignup = lazyPage(() => import("@/pages/InvestorSignup"), "InvestorSignup");
const ApplicationStatus = lazyPage(() => import("@/pages/ApplicationStatus"), "ApplicationStatus");
const PrivacyPolicy = lazyPage(() => import("@/pages/LegalPage"), "PrivacyPolicy");
const TermsOfUse = lazyPage(() => import("@/pages/LegalPage"), "TermsOfUse");
const NotFound = lazyPage(() => import("@/pages/NotFound"), "NotFound");
const StartupDashboard = lazyPage(() => import("@/pages/StartupDashboard"), "StartupDashboard");
const StartupProfile = lazyPage(() => import("@/pages/StartupProfile"), "StartupProfile");
const StartupCohort = lazyPage(() => import("@/pages/StartupCohort"), "StartupCohort");
const StartupEvents = lazyPage(() => import("@/pages/StartupEvents"), "StartupEvents");
const StartupInvestments = lazyPage(() => import("@/pages/StartupInvestments"), "StartupInvestments");
const StartupDocuments = lazyPage(() => import("@/pages/StartupDocuments"), "StartupDocuments");
const StartupNotifications = lazyPage(() => import("@/pages/StartupNotifications"), "StartupNotifications");
const StartupSettings = lazyPage(() => import("@/pages/StartupSettings"), "StartupSettings");
const InvestorDashboard = lazyPage(() => import("@/pages/InvestorDashboard"), "InvestorDashboard");
const InvestorProfile = lazyPage(() => import("@/pages/InvestorProfile"), "InvestorProfile");
const StartupDirectory = lazyPage(() => import("@/pages/StartupDirectory"), "StartupDirectory");
const StartupDetail = lazyPage(() => import("@/pages/StartupDetail"), "StartupDetail");
const InvestorEvents = lazyPage(() => import("@/pages/InvestorEvents"), "InvestorEvents");
const InvestmentHistory = lazyPage(() => import("@/pages/InvestmentHistory"), "InvestmentHistory");
const InvestorDocuments = lazyPage(() => import("@/pages/InvestorDocuments"), "InvestorDocuments");
const InvestorConnections = lazyPage(() => import("@/pages/InvestorConnections"), "InvestorConnections");
const InvestorNotifications = lazyPage(() => import("@/pages/InvestorNotifications"), "InvestorNotifications");
const InvestorSettings = lazyPage(() => import("@/pages/InvestorSettings"), "InvestorSettings");
const AdminDashboard = lazyPage(() => import("@/pages/AdminDashboard"), "AdminDashboard");
const AdminApplications = lazyPage(() => import("@/pages/AdminApplications"), "AdminApplications");
const AdminStartups = lazyPage(() => import("@/pages/AdminStartups"), "AdminStartups");
const AdminInvestors = lazyPage(() => import("@/pages/AdminInvestors"), "AdminInvestors");
const AdminCohorts = lazyPage(() => import("@/pages/AdminCohorts"), "AdminCohorts");
const AdminCohortDetail = lazyPage(() => import("@/pages/AdminCohortDetail"), "AdminCohortDetail");
const AdminEvents = lazyPage(() => import("@/pages/AdminEvents"), "AdminEvents");
const AdminConnections = lazyPage(() => import("@/pages/AdminConnections"), "AdminConnections");
const AdminEvaluations = lazyPage(() => import("@/pages/AdminEvaluations"), "AdminEvaluations");
const AdminPitchSubmissions = lazyPage(() => import("@/pages/AdminPitchSubmissions"), "AdminPitchSubmissions");
const AdminOpportunities = lazyPage(() => import("@/pages/AdminOpportunities"), "AdminOpportunities");
const AdminInquiries = lazyPage(() => import("@/pages/AdminInquiries"), "AdminInquiries");
const AdminInvestments = lazyPage(() => import("@/pages/AdminInvestments"), "AdminInvestments");
const AdminDocuments = lazyPage(() => import("@/pages/AdminDocuments"), "AdminDocuments");
const AdminNotifications = lazyPage(() => import("@/pages/AdminNotifications"), "AdminNotifications");
const AdminReports = lazyPage(() => import("@/pages/AdminReports"), "AdminReports");
const AdminActivityPage = lazyPage(() => import("@/pages/AdminActivityPage"), "AdminActivityPage");
const AdminSettings = lazyPage(() => import("@/pages/AdminSettings"), "AdminSettings");
const routeTitles = [
    ["/signup/startup", "Startup Registration · TRACE Angel X"],
    ["/signup/investor", "Angel Registration · TRACE Angel X"],
    ["/login", "Sign In · TRACE Angel X"],
    ["/forgot-password", "Forgot Password · TRACE Angel X"],
    ["/reset-password", "Reset Password · TRACE Angel X"],
    ["/application-status", "Application Status · TRACE Angel X"],
    ["/privacy", "Privacy Policy · TRACE Angel X"],
    ["/terms", "Terms of Use · TRACE Angel X"],
    ["/events/", "Event Details · TRACE Angel X"],
    ["/startup", "Startup Portal · TRACE Angel X"],
    ["/investor", "Angel Portal · TRACE Angel X"],
    ["/admin", "Admin Portal · TRACE Angel X"],
];

const RouteTitle = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        const match = routeTitles.find(([prefix]) => pathname.startsWith(prefix));
        document.title = match ? match[1] : "TRACE Angel X — Startup & Angel Investment Network";
    }, [pathname]);
    return null;
};

function App() {
    return (<BrowserRouter>
      <RouteTitle />
      <Toaster position="top-right" toastOptions={{ duration: 3500 }}/>
      <Suspense fallback={<div className="grid min-h-[50vh] place-items-center text-sm text-slate-500" role="status">Loading page…</div>}>
      <Routes>
        {/* Public marketing site */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />}/>
          <Route path="/events/:id" element={<PublicEventDetail />}/>
          <Route path="/privacy" element={<PrivacyPolicy />}/>
          <Route path="/terms" element={<TermsOfUse />}/>
        </Route>

        {/* Guest-only auth pages */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />}/>
            <Route path="/signup/startup" element={<StartupSignup />}/>
            <Route path="/signup/investor" element={<InvestorSignup />}/>
            <Route path="/forgot-password" element={<ForgotPassword />}/>
            <Route path="/reset-password/:token" element={<ResetPassword />}/>
          </Route>
        </Route>

        {/* Pending / rejected / suspended accounts */}
        <Route element={<StatusRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/application-status" element={<ApplicationStatus />}/>
          </Route>
        </Route>

        {/* Startup dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["STARTUP"]}/>}>
          <Route path="/startup" element={<DashboardLayout navItems={startupNav} roleLabel="Startup" basePath="/startup"/>}>
            <Route index element={<StartupDashboard />}/>
            <Route path="profile" element={<StartupProfile />}/>
            <Route path="cohort" element={<StartupCohort />}/>
            <Route path="curated-startups" element={<StartupDirectory basePath="/startup" />}/>
            <Route path="curated-startups/:id" element={<StartupDetail />}/>
            <Route path="events" element={<StartupEvents />}/>
            <Route path="investments" element={<StartupInvestments />}/>
            <Route path="opportunities" element={<Navigate replace to="/startup/investments#opportunities"/>}/>
            <Route path="documents" element={<StartupDocuments />}/>
            <Route path="pitches" element={<Navigate replace to="/startup#pitches"/>}/>
            <Route path="evaluation" element={<Navigate replace to="/startup/cohort#evaluation"/>}/>
            <Route path="inquiries" element={<Navigate replace to="/startup#inquiries"/>}/>
            <Route path="introductions" element={<Navigate replace to="/startup/investments#introductions"/>}/>
            <Route path="notifications" element={<StartupNotifications />}/>
            <Route path="settings" element={<StartupSettings />}/>
          </Route>
        </Route>

        {/* Angel dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["INVESTOR"]}/>}>
          <Route path="/investor" element={<DashboardLayout navItems={investorNav} roleLabel="Angel" basePath="/investor"/>}>
            <Route index element={<InvestorDashboard />}/>
            <Route path="profile" element={<InvestorProfile />}/>
            <Route path="startups" element={<StartupDirectory />}/>
            <Route path="startups/:id" element={<StartupDetail />}/>
            <Route path="events" element={<InvestorEvents />}/>
            <Route path="investments" element={<InvestmentHistory />}/>
            <Route path="documents" element={<InvestorDocuments />}/>
            <Route path="connections" element={<InvestorConnections />}/>
            <Route path="inquiries" element={<Navigate replace to="/investor#inquiries"/>}/>
            <Route path="notifications" element={<InvestorNotifications />}/>
            <Route path="settings" element={<InvestorSettings />}/>
          </Route>
        </Route>

        {/* Admin dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["TRACE ADMIN"]}/>}>
          <Route path="/admin" element={<DashboardLayout navItems={adminNav} roleLabel="TRACE Admin" basePath="/admin"/>}>
            <Route index element={<AdminDashboard />}/>
            <Route path="applications" element={<AdminApplications />}/>
            <Route path="startups" element={<AdminStartups />}/>
            <Route path="investors" element={<AdminInvestors />}/>
            <Route path="cohorts" element={<AdminCohorts />}/>
            <Route path="cohorts/:id" element={<AdminCohortDetail />}/>
            <Route path="events" element={<AdminEvents />}/>
            <Route path="connections" element={<AdminConnections />}/>
            <Route path="evaluations" element={<AdminEvaluations />}/>
            <Route path="pitches" element={<AdminPitchSubmissions />}/>
            <Route path="inquiries" element={<AdminInquiries />}/>
            <Route path="investments" element={<AdminInvestments />}/>
            <Route path="opportunities" element={<AdminOpportunities />}/>
            <Route path="documents" element={<AdminDocuments />}/>
            <Route path="notifications" element={<AdminNotifications />}/>
            <Route path="reports" element={<AdminReports />}/>
            <Route path="activity" element={<AdminActivityPage />}/>
            <Route path="settings" element={<AdminSettings />}/>
          </Route>
        </Route>

        <Route path="/404" element={<NotFound />}/>
        <Route path="*" element={<Navigate to="/404" replace/>}/>
      </Routes>
      </Suspense>
    </BrowserRouter>);
}
export default App;
