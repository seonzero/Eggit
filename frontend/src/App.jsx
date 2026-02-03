import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
import DeveloperTest from './pages/test/DeveloperTest/DeveloperTest';
import LoginPage from './pages/auth/LoginPage';
import AuthCallback from './pages/auth/AuthCallBack';
import BlogCreationPage from './pages/blog/BlogCreationPage';
import BlogPostingPage from './pages/blog/BlogPostingPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import AiDebugConsole from './pages/debug/AiDebugConsole';
import ZoomGuardian from './components/common/ZoomGuardian';
import NotificationPopup from './components/common/NotificationPopup';
import GuestbookModal from './components/modals/GuestbookModal';
import EvolutionOverlay from './components/common/EvolutionOverlay';
import useNotificationStore from './store/useNotificationStore';

/**
 * 앱 루트 컴포넌트 - 라우팅 설정
 */
function App() {
  const { toast, modal, hideToast, hideModal } = useNotificationStore();

  return (
    <>
      <ZoomGuardian />
      <NotificationPopup
        toast={toast}
        modal={modal}
        onToastClose={hideToast}
        onModalClose={hideModal}
      />
      <EvolutionOverlay />
      <BrowserRouter>
        <GuestbookModal />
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

          {/* [추가됨] AI 데이터 입출력 테스트 및 디버깅 페이지 */}
          <Route path="/debug" element={<ProtectedRoute><AiDebugConsole /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;