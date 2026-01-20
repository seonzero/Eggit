import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
import DeveloperTest from './pages/DeveloperTest';
import LoginPage from './pages/LoginPage';
import AuthCallback from './pages/AuthCallBack';
import BlogCreateGuide from './pages/BlogCreateGuide';
import BlogPostEditor from './pages/BlogPostEditor';

/**
 * 앱 루트 컴포넌트 - 라우팅 설정
 */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/test" element={<DeveloperTest />} />
        <Route path="/blog/create-guide" element={<BlogCreateGuide />} />
        <Route path="/blog/post" element={<BlogPostEditor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;