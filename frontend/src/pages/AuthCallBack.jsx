import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

export default function AuthCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const processedRef = useRef(false);

    useEffect(() => {
        const code = searchParams.get("code");

        if (code && !processedRef.current) {
            processedRef.current = true;

            console.log("GitHub Code 전송:", code);

            // [Vite 환경변수 사용 확인]
            const API_BASE_URL = import.meta.env.VITE_API_URL;

            axios.post(`${API_BASE_URL}/auth/login/github`, null, {
                params: { code }
            })
                .then((res) => {
                    console.log("로그인 성공:", res.data);

                    // ⚠️ [중요 수정] 키 이름을 'access_token'으로 통일해야 합니다!
                    // (BlogCreationPage.jsx에서 'access_token'을 찾기 때문)
                    localStorage.setItem("access_token", res.data.access_token);

                    // (선택) 만약 user 정보도 같이 온다면 저장해두면 좋음
                    // localStorage.setItem("user_info", JSON.stringify(res.data.user));

                    // 2. 페이지 이동 로직
                    const hasTested = localStorage.getItem("hasCompletedTest");

                    if (hasTested) {
                        navigate("/", { replace: true });
                    } else {
                        navigate("/test", { replace: true });
                    }
                })
                .catch((err) => {
                    console.error("로그인 에러:", err);
                    alert("로그인에 실패했습니다. 서버 상태를 확인해주세요.");
                    navigate("/login", { replace: true });
                });
        }
    }, [searchParams, navigate]);

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '18px'
        }}>
            <p>🔄 GitHub 로그인 처리 중입니다...</p>
            <p style={{ fontSize: '14px', color: '#666' }}>잠시만 기다려주세요.</p>
        </div>
    );
}