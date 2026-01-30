import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
import DeveloperTest from './pages/DeveloperTest';
import LoginPage from './pages/LoginPage';
import AuthCallback from './pages/AuthCallBack';
import BlogCreationPage from './pages/BlogCreationPage';
import BlogPostingPage from './pages/BlogPostingPage';
import ProtectedRoute from './components/ProtectedRoute';
import AiDebugConsole from './pages/AiDebugConsole';
import Guestbook from './pages/Guestbook';

/**
 * 앱 루트 컴포넌트 - 라우팅 설정
 */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 공개 라우트 */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* 보호된 라우트 */}
        <Route path="/" element={<ProtectedRoute><MainPage /></ProtectedRoute>} />
        <Route path="/friend/:username" element={<ProtectedRoute><MainPage /></ProtectedRoute>} />
        <Route path="/test" element={<ProtectedRoute><DeveloperTest /></ProtectedRoute>} />
        <Route path="/blog/create" element={<ProtectedRoute><BlogCreationPage /></ProtectedRoute>} />
        <Route path="/blog/post" element={<ProtectedRoute><BlogPostingPage /></ProtectedRoute>} />
        <Route path="/guestbook" element={<ProtectedRoute><Guestbook /></ProtectedRoute>} />

        {/* [추가됨] AI 데이터 입출력 테스트 및 디버깅 페이지 */}
        <Route path="/debug" element={<ProtectedRoute><AiDebugConsole /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;