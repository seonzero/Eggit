import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/child/*.png', { eager: true });
const avatarPaths = Object.values(avatarImages).map(mod => mod.default);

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
    const processedRef = useRef(false);
    const [currentCharIdx, setCurrentCharIdx] = useState(0);

    // Rotate characters
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentCharIdx(prev => (prev + 1) % avatarPaths.length);
        }, 150); // Fast rotation
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const code = searchParams.get("code");

        if (code && !processedRef.current) {
            processedRef.current = true;

            // Wait a bit to show the cool animation
            setTimeout(() => {
                axios.post(`${import.meta.env.VITE_API_URL}/auth/login/github`, null, {
                    params: { code }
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

                        // 4. 백엔드에서 받은 has_avatar로 판단
                        const hasAvatar = res.data.has_avatar;

                        if (hasAvatar) {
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
            }, 1500); // 1.5s delay for effect
        }
    }, [searchParams, navigate]);

    return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50 overflow-hidden">
            <div className="relative flex flex-col items-center gap-8">
                {/* Character Rotation Area */}
                <div className="w-40 h-40 relative flex items-center justify-center">
                    {/* Spinning ring background */}
                    <div className="absolute inset-0 border-8 border-gray-200 border-t-blue-500 rounded-full animate-spin"></div>

                    {/* Character image */}
                    <div className="relative w-28 h-28 flex items-center justify-center z-10">
                        {avatarPaths.length > 0 && (
                            <img
                                src={avatarPaths[currentCharIdx]}
                                alt="Loading Character"
                                className="w-full h-full object-contain animate-bounce-slow"
                            />
                        )}
                    </div>
                </div>

                {/* Text Area */}
                <div className="text-center space-y-3 z-10">
                    <h2 className="text-2xl font-black text-gray-800 tracking-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                        GitHub로 로그인 중이에요
                    </h2>
                    <div className="flex gap-1 justify-center">
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                </div>
            </div>

            {/* Background elements */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '30px 30px' }}></div>
        </div>
    );
}