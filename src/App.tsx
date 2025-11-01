import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { CreativeLabsPage } from './pages/CreativeLabsPage';
import { LearningHubPage } from './pages/LearningHubPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CourseBuilderPage } from './pages/CourseBuilderPage';
import { WorkshopPage } from './pages/WorkshopPage';
import { MentorshipPage } from './pages/MentorshipPage';
import { ProfilePage } from './pages/ProfilePage';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/creative-labs" element={<CreativeLabsPage />} />
          <Route path="/learning" element={<LearningHubPage />} />
          <Route path="/course/:id" element={<CourseDetailPage />} />
          <Route path="/course-builder" element={<CourseBuilderPage />} />
          <Route path="/course-builder/:id" element={<CourseBuilderPage />} />
          <Route path="/workshops" element={<WorkshopPage />} />
          <Route path="/mentorship" element={<MentorshipPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
