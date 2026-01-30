import axios from 'axios';

/**
 * [보안 강화] 중앙화된 Axios 인스턴스
 * - withCredentials: true 설정을 통해 HttpOnly 쿠키(access_token)를 서버로 자동 전송합니다.
 * - localStorage의 access_token은 하위 호환성을 위해 Authorization 헤더에 유지하지만,
 *   궁극적으로는 쿠키 기반 인증으로 전환하여 XSS 공격 위험을 낮춥니다.
 */
const instance = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true, // 쿠키 전송 허용
});

// 요청 인터셉터: localStorage에 토큰이 있으면 헤더에 추가 (하위 호환성)
instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 응답 인터셉터: 401 에러 발생 시 로그아웃 처리 등 공통 로직
instance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            console.error('인증 만료 또는 자격 증명 오류');
            // 로그아웃 처리 로직 등을 여기에 추가할 수 있습니다.
        }
        return Promise.reject(error);
    }
);

export default instance;
