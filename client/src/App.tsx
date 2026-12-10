import { Navigate, Route, Routes } from 'react-router';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { ShareSecretPage } from './pages/ShareSecretPage';
import { ViewSecretPage } from './pages/ViewSecretPage';
import { ROUTE_PATHS } from './routePaths';

export function App() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.shareSecret} element={<ShareSecretPage />} />
      <Route path={ROUTE_PATHS.howItWorks} element={<HowItWorksPage />} />
      <Route path={ROUTE_PATHS.viewSecret} element={<ViewSecretPage />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.shareSecret} replace />} />
    </Routes>
  );
}
