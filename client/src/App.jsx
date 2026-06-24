import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar         from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import useAuthStore   from './store/useAuthStore';

import Landing    from './pages/Landing';
import Login      from './pages/Login';
import Signup     from './pages/Signup';
import Dashboard  from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import QuizPreview from './pages/QuizPreview';
import CreateRoom from './pages/CreateRoom';
import HostLobby  from './pages/HostLobby';
import JoinRoom   from './pages/JoinRoom';
import LiveQuiz   from './pages/LiveQuiz';
import Results    from './pages/Results';
import History    from './pages/History';
import Analytics  from './pages/Analytics';

function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  // On first render, attempt to restore the session from the HTTP-only cookie.
  // If the cookie is valid, useAuthStore will be populated silently.
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <Navbar />
      <main className="pt-16">
        <Routes>
          {/* Public routes */}
          <Route path="/"       element={<Landing />} />
          <Route path="/login"  element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/host/create" element={<ProtectedRoute><CreateQuiz /></ProtectedRoute>} />
          <Route path="/quiz/:id"    element={<ProtectedRoute><QuizPreview /></ProtectedRoute>} />
          <Route path="/room/create" element={<ProtectedRoute><CreateRoom /></ProtectedRoute>} />
          <Route path="/host/lobby/:roomCode" element={<ProtectedRoute><HostLobby /></ProtectedRoute>} />
          <Route path="/join" element={<ProtectedRoute><JoinRoom /></ProtectedRoute>} />
          <Route path="/play/:roomCode" element={<ProtectedRoute><LiveQuiz /></ProtectedRoute>} />
          <Route path="/results/:attemptId" element={<ProtectedRoute><Results /></ProtectedRoute>} />
          <Route path="/history"   element={<ProtectedRoute><History /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />

          {/* 404 */}
          <Route
            path="*"
            element={
              <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                  <h2 className="text-6xl font-bold text-white mb-4">404</h2>
                  <p className="text-[var(--color-muted)]">Page not found.</p>
                </div>
              </div>
            }
          />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
