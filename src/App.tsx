import { HashRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { LangProvider } from './lib/i18n'
import { CertificatePage } from './pages/CertificatePage'
import { ExamPage } from './pages/ExamPage'
import { HomePage } from './pages/HomePage'
import { LessonPage } from './pages/LessonPage'
import { OlympiadPage } from './pages/OlympiadPage'
import { AtlasPage } from './pages/AtlasPage'
import { NotFound } from './pages/NotFound'
import { ProgressPage } from './pages/ProgressPage'
import { TeacherPage } from './pages/TeacherPage'
import { TrackPage } from './pages/TrackPage'

export default function App() {
  return (
    <LangProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="atlas" element={<AtlasPage />} />
            <Route path="olimpiada" element={<OlympiadPage />} />
            <Route path="t/:trackId" element={<TrackPage />} />
            <Route path="l/:lessonId" element={<LessonPage />} />
            <Route path="exam/:trackId" element={<ExamPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="ustoz" element={<TeacherPage />} />
            <Route path="sertifikat/:trackId" element={<CertificatePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </LangProvider>
  )
}
