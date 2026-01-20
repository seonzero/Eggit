import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

export default function AuthCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const processedRef = useRef(false); // 중복 호출 방지

    useEffect(() => {
        const code = searchParams.get("code");

        // 코드가 있고, 아직 처리되지 않았을 때만 실행
        if (code && !processedRef.current) {
            processedRef.current = true; // 처리됨 플래그 세우기

            console.log("GitHub Code 전송:", code);

            axios.post(`${import.meta.env.VITE_API_URL}/auth/login/github`, null, {
                params: { code } // 백엔드가 query string(?code=...)으로 받는지 확인 필요
            })
                .then((res) => {
                    console.log("로그인 성공:", res.data);

                    // 1. 토큰 저장
                    localStorage.setItem("token", res.data.access_token);

                    // 2. [수정됨] 성향 테스트 완료 여부 확인
                    // 실제로는 백엔드에서 user.has_tested 정보를 받아와야 함
                    // 프로토타입에서는 로컬 스토리지로 흉내냄
                    const hasTested = localStorage.getItem("hasCompletedTest");

                    if (hasTested) {
                        navigate("/", { replace: true }); // 이미 했으면 메인으로
                    } else {
                        navigate("/test", { replace: true }); // 안 했으면 테스트 페이지로
                    }
                })
                .catch((err) => {
                    console.error("로그인 에러 (백엔드 없음?):", err);
                    // [프로토타입용] 백엔드 없어도 통과시키기
                    console.log("⚠️ 프로토타입 모드: 임시 토큰으로 로그인 처리합니다.");
                    localStorage.setItem("token", "prototype-temp-token");

                    // 프로토타입에서도 테스트 여부 체크
                    const hasTested = localStorage.getItem("hasCompletedTest");
                    if (hasTested) {
                        navigate("/", { replace: true });
                    } else {
                        navigate("/test", { replace: true });
                    }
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