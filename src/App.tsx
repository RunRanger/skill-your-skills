import { Route, Routes } from 'react-router-dom';
import { NotFoundView } from './features/NotFoundView';
import { AdminPage } from './features/admin/AdminPage';
import { AthletePrintPage } from './features/print/AthletePrintPage';
import { TemplatePrintPage } from './features/print/TemplatePrintPage';
import { AthleteQrPage } from './features/print/AthleteQrPage';
import { AthleteView } from './features/athlete/AthleteView';
import { AthleteEditorPage } from './features/coach/AthleteEditorPage';
import { AthletesPage } from './features/coach/AthletesPage';
import { CoachLayout } from './features/coach/CoachLayout';
import { RequestsPage } from './features/coach/RequestsPage';
import { TemplateEditorPage } from './features/coach/TemplateEditorPage';
import { TemplatesPage } from './features/coach/TemplatesPage';
import { TeamSettingsPage } from './features/coach/TeamSettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<NotFoundView />} />

      {/* Athletenansicht: kein Login, Zugang nur ueber den geheimen Token in der URL. */}
      <Route path="/a/:id" element={<AthleteView />} />

      {/*
        Druckansichten. Eigene Seiten, damit der Ausdruck in einem neuen Tab
        aufgeht und nichts von der App-Oberflaeche mitnimmt. Der Athleten-Bogen
        haengt am selben geheimen Token wie die Athletenansicht.
      */}
      <Route path="/druck/template/:id" element={<TemplatePrintPage />} />
      <Route path="/druck/athlet/:id" element={<AthletePrintPage />} />
      <Route path="/druck/qr/:teamId" element={<AthleteQrPage />} />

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
        <Route path="einstellungen" element={<TeamSettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}
