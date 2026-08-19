import { Route, Routes } from 'react-router-dom';
import { NotFoundView } from './features/NotFoundView';
import { AdminPage } from './features/admin/AdminPage';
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
      <Route path="/" element={<NotFoundView />} />

      {/* Athletenansicht: kein Login, Zugang nur ueber den geheimen Token in der URL. */}
      <Route path="/a/:token" element={<AthleteView />} />

      {/* Teamverwaltung — der einzige Bereich mit Anmeldung. */}
      <Route path="/admin" element={<AdminPage />} />

      {/*
        Es gibt bewusst keine Seite unter "/coach": jedes Team hat seinen eigenen
        geheimen Link, und wer nur die Domain kennt, soll keine Liste aller Teams
        vorfinden. "/coach" faellt deshalb auf "Kein Nutzer gefunden".
      */}
      <Route path="/coach/:token" element={<CoachLayout />}>
        <Route index element={<RequestsPage />} />
        <Route path="athleten" element={<AthletesPage />} />
        <Route path="athleten/:id" element={<AthleteEditorPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="templates/:id" element={<TemplateEditorPage />} />
      </Route>

      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}
