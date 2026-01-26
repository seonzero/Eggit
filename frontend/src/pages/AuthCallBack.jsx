import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

// 간단한 토스트 알림 함수
function showToast(message) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 9999;
        font-weight: 600;
        animation: slideIn 0.3s ease-out;
    `;

    document.body.appendChild(toast);

    // 3초 후 자동 제거
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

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

                    // 2. 아바타 정보 저장 (있다면)
                    if (res.data.avatar) {
                        localStorage.setItem("avatar", JSON.stringify(res.data.avatar));
                    }

                    // 3. 🎯 퀘스트 체크인 결과 확인 및 알림
                    if (res.data.quest_check_in) {
                        const questResult = res.data.quest_check_in;

                        if (!questResult.already_completed && questResult.exp_gained > 0) {
                            // 첫 출석: 토스트 알림 표시
                            const message = `${questResult.message} (Lv.${questResult.new_level})`;

                            // 간단한 토스트 알림 (3초 후 자동 사라짐)
                            showToast(message);

                            console.log("✅ 출석 완료!", questResult);
                        } else {
                            console.log("ℹ️ 오늘 이미 출석했습니다.");
                        }
                    }

                    // 4. [수정됨] 백엔드에서 받은 has_avatar로 판단
                    // 아바타가 있으면 설문조사를 이미 완료한 것
                    const hasAvatar = res.data.has_avatar;

                    if (hasAvatar) {
                        // 이미 설문조사를 완료했으면 메인으로
                        navigate("/", { replace: true });
                    } else {
                        // 설문조사를 하지 않았으면 테스트 페이지로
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