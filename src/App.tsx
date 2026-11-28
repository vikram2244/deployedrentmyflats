import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

// Public & Location Pages
import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { CitiesPage } from './pages/CitiesPage';
import { CityDetailPage } from './pages/CityDetailPage';
import { LocalityDetailPage } from './pages/LocalityDetailPage';
import { CmsContentPage } from './pages/CmsContentPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { FormsHubPage } from './pages/FormsHubPage';
import { FormDocumentPage } from './pages/FormDocumentPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Auth Pages
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';

// Member & Owner Pages
import { DashboardPage } from './pages/DashboardPage';
import { SavedFlatsPage } from './pages/SavedFlatsPage';
import { ComparePage } from './pages/ComparePage';
import { UserEnquiriesPage } from './pages/UserEnquiriesPage';
import { ProfilePage } from './pages/ProfilePage';
import { MyListingsPage } from './pages/MyListingsPage';
import { ListingFormPage } from './pages/ListingFormPage';

// Admin Console (15 Routes)
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminListingsPage } from './pages/admin/AdminListingsPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
import { AdminCitiesPage } from './pages/admin/AdminCitiesPage';
import { AdminAreasPage } from './pages/admin/AdminAreasPage';
import { AdminHomepagePage } from './pages/admin/AdminHomepagePage';
import { AdminPagesPage } from './pages/admin/AdminPagesPage';
import { AdminNavigationPage } from './pages/admin/AdminNavigationPage';
import { AdminFormsCatalogPage } from './pages/admin/AdminFormsCatalogPage';
import { AdminSubmissionsPage } from './pages/admin/AdminSubmissionsPage';
import { AdminMediaPage } from './pages/admin/AdminMediaPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminActivityPage } from './pages/admin/AdminActivityPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <SiteConfigProvider>
              <CompareProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <Layout>
                    <Routes>
                      {/* Public Marketplace & Location Routes */}
                      <Route path="/" element={<HomePage />} />
                      <Route path="/properties" element={<PropertiesPage />} />
                      <Route path="/properties/:listingId" element={<PropertyDetailPage />} />
                      <Route path="/cities" element={<CitiesPage />} />
                      <Route path="/cities/:citySlug" element={<CityDetailPage />} />
                      <Route path="/areas/:citySlug/:areaSlug" element={<LocalityDetailPage />} />

                      {/* Public CMS & Brand Routes */}
                      <Route path="/services" element={<CmsContentPage slug="services" />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/faq" element={<CmsContentPage slug="faq" />} />
                      <Route path="/privacy" element={<CmsContentPage slug="privacy" />} />
                      <Route path="/terms" element={<CmsContentPage slug="terms" />} />

                      {/* Governed Forms Routes */}
                      <Route path="/forms" element={<FormsHubPage />} />
                      <Route path="/forms/:formType" element={<FormDocumentPage />} />

                      {/* Authentication Routes */}
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                      {/* Protected Member Routes */}
                      <Route
                        path="/dashboard"
                        element={
                          <ProtectedRoute>
                            <DashboardPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/saved"
                        element={
                          <ProtectedRoute>
                            <SavedFlatsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/compare"
                        element={
                          <ProtectedRoute>
                            <ComparePage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/enquiries"
                        element={
                          <ProtectedRoute>
                            <UserEnquiriesPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute>
                            <ProfilePage />
                          </ProtectedRoute>
                        }
                      />

                      {/* Protected Owner Routes */}
                      <Route
                        path="/my-listings"
                        element={
                          <ProtectedRoute requireOwnerOrAdmin>
                            <MyListingsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/my-listings/new"
                        element={
                          <ProtectedRoute requireOwnerOrAdmin>
                            <ListingFormPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/my-listings/:listingId/edit"
                        element={
                          <ProtectedRoute requireOwnerOrAdmin>
                            <ListingFormPage />
                          </ProtectedRoute>
                        }
                      />

                      {/* Protected Admin Console Routes (14 Routes) */}
                      <Route
                        path="/admin"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminDashboardPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/listings"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminListingsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/reviews"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminReviewsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/users"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminUsersPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/enquiries"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminEnquiriesPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/cities"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminCitiesPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/areas"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminAreasPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/homepage"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminHomepagePage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/pages"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminPagesPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/navigation"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminNavigationPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/forms"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminFormsCatalogPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/submissions"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminSubmissionsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/media"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminMediaPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/settings"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminSettingsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/activity"
                        element={
                          <ProtectedRoute requireAdmin>
                            <AdminActivityPage />
                          </ProtectedRoute>
                        }
                      />

                      {/* 404 Catch-All */}
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Layout>
                </BrowserRouter>
              </CompareProvider>
            </SiteConfigProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
