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
import GlobalLoadingModal from './components/GlobalLoadingModal';
// [추가] AI 생성 상태 관리를 위한 Provider Import
import { GenerationProvider } from './contexts/GenerationContext';

/**
 * 앱 루트 컴포넌트 - 라우팅 설정
 */
function App() {
  return (
    <BrowserRouter>
      {/* [핵심] GenerationProvider로 Routes를 감싸야 합니다.
          이렇게 해야 MainPage(아바타 말풍선)와 BlogPostingPage(글쓰기)가
          동일한 AI 작업 상태(genStatus)를 공유할 수 있습니다.
      */}
      <GenerationProvider>
        <GlobalLoadingModal /> {/* [추가] 모든 페이지 위에 뜸 */}
        <Routes>
          {/* 공개 라우트 */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* 보호된 라우트 */}
          <Route path="/" element={<ProtectedRoute><MainPage /></ProtectedRoute>} />
          <Route path="/friend/:username" element={<ProtectedRoute><MainPage /></ProtectedRoute>} />
          <Route path="/test" element={<ProtectedRoute><DeveloperTest /></ProtectedRoute>} />
          <Route path="/blog/create" element={<ProtectedRoute><BlogCreationPage /></ProtectedRoute>} />
          
          {/* 블로그 작성 페이지 */}
          <Route path="/blog/post" element={<ProtectedRoute><BlogPostingPage /></ProtectedRoute>} />
          
          <Route path="/guestbook" element={<ProtectedRoute><Guestbook /></ProtectedRoute>} />

          {/* AI 데이터 입출력 테스트 및 디버깅 페이지 */}
          <Route path="/debug" element={<ProtectedRoute><AiDebugConsole /></ProtectedRoute>} />
        </Routes>
      </GenerationProvider>
    </BrowserRouter>
  );
}

export default App;