import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { Navbar } from './components/shared/Navbar';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { CitizenDashboard } from './pages/citizen/Dashboard';
import { ReportLeak } from './pages/citizen/ReportLeak';
import { Leaderboard } from './pages/citizen/Leaderboard';
import { AuthorityDashboard } from './pages/authority/Dashboard';

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({ 
  children, 
  allowedRoles 
}) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { user } = useAuthStore();
  
  const showNavbar = user?.role === 'CITIZEN' && 
                    !location.pathname.includes('/login') && 
                    !location.pathname.includes('/authority') &&
                    location.pathname !== '/';

  return (
    <>
      {children}
      {showNavbar && <Navbar />}
    </>
  );
};

function App() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          {/* ✅ NEW: Landing Page */}
          <Route 
            path="/" 
            element={
              isAuthenticated ? (
                <Navigate 
                  to={user?.role === 'AUTHORITY' ? '/authority/dashboard' : '/citizen/dashboard'} 
                  replace 
                />
              ) : (
                <LandingPage />
              )
            } 
          />

          {/* Login */}
          <Route 
            path="/login" 
            element={
              isAuthenticated ? (
                <Navigate 
                  to={user?.role === 'AUTHORITY' ? '/authority/dashboard' : '/citizen/dashboard'} 
                  replace 
                />
              ) : (
                <Login />
              )
            } 
          />

          {/* Citizen Routes */}
          <Route path="/citizen/dashboard" element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <CitizenDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/citizen/report" element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <ReportLeak />
            </ProtectedRoute>
          } />
          
          <Route path="/citizen/leaderboard" element={
            <ProtectedRoute allowedRoles={['CITIZEN']}>
              <Leaderboard />
            </ProtectedRoute>
          } />

          {/* Authority Routes */}
          <Route path="/authority/dashboard" element={
            <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
              <AuthorityDashboard />
            </ProtectedRoute>
          } />

          {/* 404 Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;