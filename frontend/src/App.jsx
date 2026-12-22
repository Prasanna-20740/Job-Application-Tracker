import { lazy, Suspense } from 'react';
import Home from './pages/Home';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/errors/ErrorBoundary';
import { Toaster } from './components/ui/sonner';
import PWAControls from './components/pwa/PWAControls';

const Layout = lazy(() => import('./layouts/Layout'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const HrLayout = lazy(() => import('./layouts/HrLayout'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const HRRegistrationStatus = lazy(() => import('./pages/HRRegistrationStatus'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminHRVerification = lazy(() => import('./pages/admin/AdminHRVerification'));
const AdminJobs = lazy(() => import('./pages/admin/AdminJobs'));
const AdminApplications = lazy(() => import('./pages/admin/AdminApplications'));
const AdminActivity = lazy(() => import('./pages/admin/AdminActivity'));
const HrDashboard = lazy(() => import('./pages/HrDashboard'));
const HrApplications = lazy(() => import('./pages/hr/HrApplications'));
const HrReports = lazy(() => import('./pages/hr/HrReports'));
const HrAddJob = lazy(() => import('./pages/hr/HrAddJob'));
const HrJobs = lazy(() => import('./pages/hr/HrJobs'));
const Applications = lazy(() => import('./pages/Applications'));
const JobSearch = lazy(() => import('./pages/JobSearch'));
const JobOpenings = lazy(() => import('./pages/JobOpenings'));
const RecommendedJobs = lazy(() => import('./pages/RecommendedJobs'));
const JobDetails = lazy(() => import('./pages/JobDetails'));
const MyApplications = lazy(() => import('./pages/MyApplications'));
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
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <PWAControls />
        <ErrorBoundary>
          <Routes>
            {/* Public Routes */}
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
              path="/login"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<PageLoading />}>
                    <Login />
                  </Suspense>
                </ErrorBoundary>
              }
            />
            <Route
              path="/register"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<PageLoading />}>
                    <Register />
                  </Suspense>
                </ErrorBoundary>
              }
            />
            <Route
              path="/registration-status"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<PageLoading />}>
                    <HRRegistrationStatus />
                  </Suspense>
                </ErrorBoundary>
              }
            />



            {/* Admin Portal */}
            <Route element={<PrivateRoute allowedRoles={['ADMIN']} />}>
              <Route
                path="/admin"
                element={<Navigate to="/admin/dashboard" replace />}
              />

              <Route
                element={
                  <Suspense fallback={<PageLoading />}>
                    <AdminLayout />
                  </Suspense>
                }
              >
                <Route
                  path="/admin/dashboard"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminDashboard />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminUsers />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/hr-verification"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminHRVerification />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/jobs"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminJobs />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/applications"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminApplications />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/activity"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <AdminActivity />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/profile"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Profile />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Settings />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
              </Route>
            </Route>

            {/* HR Portal */}
            <Route element={<PrivateRoute allowedRoles={['ADMIN', 'HR']} />}>
              <Route
                element={
                  <Suspense fallback={<PageLoading />}>
                    <HrLayout />
                  </Suspense>
                }
              >
                <Route
                  path="/hr/dashboard"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrDashboard />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/applications"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrApplications />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/jobs"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrJobs />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/jobs/new"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrAddJob />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/jobs/:id/edit"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrAddJob />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/reports"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <HrReports />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/profile"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Profile />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/hr/settings"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <Settings />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
              </Route>
            </Route>

            {/* User Portal */}
            <Route element={<PrivateRoute allowedRoles={['ADMIN', 'USER']} />}>
              <Route
                element={
                  <Suspense fallback={<PageLoading />}>
                    <Layout />
                  </Suspense>
                }
              >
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
                  path="/job-openings"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <JobOpenings />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route element={<PrivateRoute allowedRoles={['USER']} />}>
                   <Route
                      path="/recommended-jobs"
                      element={
                        <ErrorBoundary>
                           <Suspense fallback={<PageLoading />}>
                                <RecommendedJobs />
                           </Suspense>
                        </ErrorBoundary>
                        }
                    />
                </Route>
                <Route
                  path="/my-applications"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <MyApplications />
                      </Suspense>
                    </ErrorBoundary>
                  }
                />
                <Route
                  path="/jobs/:id"
                  element={
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoading />}>
                        <JobDetails />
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
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
