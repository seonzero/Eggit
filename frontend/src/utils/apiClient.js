import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

/**
 * Axios 인스턴스 생성 및 인터셉터 설정
 * 모든 요청에 자동으로 Authorization 헤더 추가
 */
const apiClient = axios.create({
    // Prefer environment variable, fallback to relative path for production robustness
    baseURL: import.meta.env.VITE_API_URL || '/api/v1',
    withCredentials: true,  // 🍪 쿠키 자동 전송
});

// 요청 인터셉터: 모든 요청에 토큰 자동 추가
apiClient.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().token;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 응답 인터셉터: 401 에러 시 자동 로그아웃
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            useAuthStore.getState().logout();
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default apiClient;
