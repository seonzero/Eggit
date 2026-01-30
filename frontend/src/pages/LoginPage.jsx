import { Github } from 'lucide-react';

const LoginPage = () => {
    // 실제 환경변수에서 가져오거나, 없다면 데모용 ID 사용 (연동 시 수정 필요)
    const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID;
    // 리다이렉트 URI (프론트엔드 주소여야 함)
    const REDIRECT_URI = `${window.location.origin}/auth/callback`;

    const handleLogin = () => {
        if (!CLIENT_ID) {
            alert("GitHub Client ID가 설정되지 않았습니다. .env 파일을 확인해주세요.");
            return;
        }
        // 깃허브 로그인 페이지로 이동
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}`;
    };

    return (
        <div
        className="min-h-screen flex items-center justify-center"
        style={{
            backgroundImage: "url('/assets/background.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
        }}
        >
      <div className="test">
            <div className=" p-8 rounded-xl shadow-lg  max-w-sm w-full text-center space-y-8">

                {/* Logo Section */}
          
                <div className="space-y-2">
                    
                    <div className="w-16 h-16 bg-gray-900 text-white rounded-xl flex items-center justify-center text-3xl font-black mx-auto shadow-md">
                        E
                    </div>
                    <h1 className="text-2xl font-black text-gray-800 tracking-widest">EGGIT</h1>
                    <p className="text-sm text-gray-500">당신의 커밋을 키워보세요 🐣</p>
                </div>
      
                {/* Login Button */}
                <button
                    onClick={handleLogin}
                    className="w-full flex items-center justify-center space-x-3 bg-gray-900 text-white py-3 px-4 rounded-lg hover:bg-gray-800 transition-all font-bold shadow-md hover:shadow-lg transform active:scale-95"
                >
                    <Github size={20} />
                    <span>GitHub로 계속하기</span>
                </button>

                <div className="text-xs text-gray-400">
                    로그인 시 eggit의 이용약관에 동의하게 됩니다.
                </div>
            </div>
      </div>

        </div>
    );
};

export default LoginPage;
