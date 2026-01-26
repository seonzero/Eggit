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
                    localStorage.setItem("access_token", res.data.access_token);

                    // 2. 실제 서버에 아바타가 있는지 확인하여 리다이렉트 결정
                    console.log("아바타 존재 여부 확인 중...");
                    axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
                        headers: { Authorization: `Bearer ${res.data.access_token}` }
                    })
                        .then((avatarRes) => {
                            console.log("기존 아바타 발견:", avatarRes.data);
                            // 아바타가 있으면 메인으로
                            localStorage.setItem("hasCompletedTest", "true");
                            navigate("/", { replace: true });
                        })
                        .catch((err) => {
                            if (err.response && err.response.status === 404) {
                                console.log("신규 유저: 아바타가 없으므로 테스트 페이지로 이동");
                                navigate("/test", { replace: true });
                            } else {
                                console.error("아바타 조회 중 실패 (그 외 에러):", err);
                                // 아바타 조회 실패 시 에러가 났더라도, 
                                // 일단은 테스트 페이지로 보내거나 상황을 지켜봄
                                navigate("/test", { replace: true });
                            }
                        });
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