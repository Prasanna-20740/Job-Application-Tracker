
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ServerError({ onRetry }) {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl bg-destructive/10">
          <AlertTriangle className="size-10 text-destructive" />
        </div>

        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-destructive">
          Error 500
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          Something went wrong
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          An unexpected error occurred while loading this page.
          Please try again. Your saved application data is not
          intentionally changed by this error.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={onRetry || (() => window.location.reload())}>
            <RefreshCw className="mr-2 size-4" />
            Try Again
          </Button>

          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <Home className="mr-2 size-4" />
            Go to Dashboard
          </Button>
        </div>
      </div>
    </main>
  );
}
