import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';

import Landing    from './pages/Landing';
import Login      from './pages/Login';
import Signup     from './pages/Signup';
import Dashboard  from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import QuizPreview from './pages/QuizPreview';
import CreateRoom from './pages/CreateRoom';
import LiveQuiz   from './pages/LiveQuiz';
import Results    from './pages/Results';
import History    from './pages/History';
import Analytics  from './pages/Analytics';

import api from './services/api';

function App() {
  useEffect(() => {
    api.get('/health')
      .then((res) => console.log('Backend:', res.data))
      .catch((err) => console.error('Backend unreachable:', err.message));
  }, []);

  return (
    <BrowserRouter>
      <Navbar />
      <main className="pt-16">
        <Routes>
          <Route path="/"                   element={<Landing />} />
          <Route path="/login"              element={<Login />} />
          <Route path="/signup"             element={<Signup />} />
          <Route path="/dashboard"          element={<Dashboard />} />
          <Route path="/host/create"        element={<CreateQuiz />} />
          <Route path="/quiz/:id"           element={<QuizPreview />} />
          <Route path="/room/create"        element={<CreateRoom />} />
          <Route path="/play/:roomId"       element={<LiveQuiz />} />
          <Route path="/results/:attemptId" element={<Results />} />
          <Route path="/history"            element={<History />} />
          <Route path="/analytics"          element={<Analytics />} />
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
