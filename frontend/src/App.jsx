
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { AuthProvider } from './context/AuthProvider';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/errors/ErrorBoundary';
import { Toaster } from './components/ui/sonner';

const Layout = lazy(() => import('./layouts/Layout'));

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Applications = lazy(() => import('./pages/Applications'));
const JobSearch = lazy(() => import('./pages/JobSearch'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const ComponentsDemo = lazy(() => import('./pages/ComponentsDemo'));

const NotFound = lazy(() => import('./pages/errors/NotFound'));

function PageLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">
          Loading page...
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Toaster position="top-right" richColors closeButton />

      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Route */}
            <Route
              path="/login"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<PageLoading />}>
                    <Login />
                  </Suspense>
                </ErrorBoundary>
              }
            />

            {/* Protected Routes */}
            <Route element={<PrivateRoute />}>
              <Route
                element={
                  <Suspense fallback={<PageLoading />}>
                    <Layout />
                  </Suspense>
                }
              >
                <Route
                  path="/"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Home />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Dashboard />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/applications"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Applications />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/job-search"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <JobSearch />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/analytics"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Analytics />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Profile />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Settings />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/components-demo"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <ComponentsDemo />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
              </Route>
            </Route>

            {/* 404 - Page Not Found */}
            <Route
              path="*"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<PageLoading />}>
                    <NotFound />
                  </Suspense>
                </ErrorBoundary>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
