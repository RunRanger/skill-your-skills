import { Navigate, Route, Routes } from 'react-router-dom';
import { AthleteView } from './features/athlete/AthleteView';
import { AthleteEditorPage } from './features/coach/AthleteEditorPage';
import { AthletesPage } from './features/coach/AthletesPage';
import { CoachLayout } from './features/coach/CoachLayout';
import { RequestsPage } from './features/coach/RequestsPage';
import { TemplateEditorPage } from './features/coach/TemplateEditorPage';
import { TemplatesPage } from './features/coach/TemplatesPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/coach" replace />} />

      {/* Athletenansicht: kein Login, Zugang nur ueber den geheimen Token in der URL. */}
      <Route path="/a/:token" element={<AthleteView />} />

      <Route path="/coach" element={<CoachLayout />}>
        <Route index element={<RequestsPage />} />
        <Route path="athleten" element={<AthletesPage />} />
        <Route path="athleten/:id" element={<AthleteEditorPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="templates/:id" element={<TemplateEditorPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/coach" replace />} />
    </Routes>
  );
}
