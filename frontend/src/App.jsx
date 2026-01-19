import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
import DeveloperTest from './pages/DeveloperTest';

/**
 * 앱 루트 컴포넌트
 * 라우팅 설정
 */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/test" element={<DeveloperTest />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;