
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { AuthProvider } from './context/AuthProvider';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/errors/ErrorBoundary';
import { Toaster } from './components/ui/sonner';

import Layout from './layouts/Layout';

import NotFound from './pages/errors/NotFound';

import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import JobSearch from './pages/JobSearch';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import ComponentsDemo from './pages/ComponentsDemo';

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
                  <Login />
                </ErrorBoundary>
              }
            />

            {/* Protected Routes */}
            <Route element={<PrivateRoute />}>
              <Route element={<Layout />}>
                <Route
                  path="/"
                  element={
                    <ErrorBoundary>
                      <Home />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <ErrorBoundary>
                      <Dashboard />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/applications"
                  element={
                    <ErrorBoundary>
                      <Applications />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/job-search"
                  element={
                    <ErrorBoundary>
                      <JobSearch />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/analytics"
                  element={
                    <ErrorBoundary>
                      <Analytics />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <ErrorBoundary>
                      <Profile />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <ErrorBoundary>
                      <Settings />
                    </ErrorBoundary>
                  }
                />

                <Route
                  path="/components-demo"
                  element={
                    <ErrorBoundary>
                      <ComponentsDemo />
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
                  <NotFound />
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
