
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl bg-muted">
          <SearchX className="size-10 text-muted-foreground" />
        </div>

        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary">
          Error 404
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          Page not found
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          Sorry, the page you're looking for doesn't exist or may have
          been moved. Please check the URL or return to your dashboard.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 size-4" />
            Go Back
          </Button>

          <Button asChild>
            <Link to="/dashboard">
              <Home className="mr-2 size-4" />
              Go to Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
