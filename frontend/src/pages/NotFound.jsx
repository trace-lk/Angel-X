import { Link } from "react-router-dom";
import { Button } from "@/components/Button";
export const NotFound = () => (<div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
    <p className="text-sm font-semibold text-primary-700">404</p>
    <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
    <p className="mt-2 max-w-sm text-sm text-slate-500">
      The page you're looking for doesn't exist or may have moved.
    </p>
    <Link to="/" className="mt-6">
      <Button>Back to Home</Button>
    </Link>
  </div>);
