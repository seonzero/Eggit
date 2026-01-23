import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
import DeveloperTest from './pages/DeveloperTest';
import LoginPage from './pages/LoginPage';
import AuthCallback from './pages/AuthCallBack';
import BlogCreationPage from './pages/BlogCreationPage';
import BlogPostingPage from './pages/BlogPostingPage';
import ProtectedRoute from './components/ProtectedRoute';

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
        <Route path="/test" element={<ProtectedRoute><DeveloperTest /></ProtectedRoute>} />
        <Route path="/blog/create" element={<ProtectedRoute><BlogCreationPage /></ProtectedRoute>} />
        <Route path="/blog/post" element={<ProtectedRoute><BlogPostingPage /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;