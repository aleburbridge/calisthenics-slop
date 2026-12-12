import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './AppContext';
import { Layout } from './components/Layout';
import { LoadingScreen } from './components/Spinner';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { SeriesDetailPage } from './pages/SeriesDetailPage';
import { ProgressionDetailPage } from './pages/ProgressionDetailPage';
import { CalendarHistoryPage } from './pages/CalendarHistoryPage';
import { AboutPage } from './pages/AboutPage';

function AuthGate() {
  const app = useApp();

  if (app.isLoadingAuth) return <LoadingScreen label="Checking your session" />;

  if (!app.user && !app.isGuest) return <LoginPage />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="series/:seriesId" element={<SeriesDetailPage />} />
        <Route path="series/:seriesId/progression/:progressionId" element={<ProgressionDetailPage />} />
        <Route path="series/:seriesId/progression/:progressionId/history" element={<CalendarHistoryPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <AuthGate />
      </AppProvider>
    </HashRouter>
  );
}
