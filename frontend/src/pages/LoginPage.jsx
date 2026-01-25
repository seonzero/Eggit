import { Github } from 'lucide-react';

const LoginPage = () => {
    const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID;
    const REDIRECT_URI = `${window.location.origin}/auth/callback`;

    const handleLogin = () => {
        if (!CLIENT_ID) {
            alert("GitHub Client ID가 설정되지 않았습니다. .env 파일을 확인해주세요.");
            return;
        }
        
        // ⚠️ [중요] scope에 'repo'와 'delete_repo' 추가 (블로그 생성/수정 권한)
        // 만약 삭제 기능을 안 쓰기로 했다면 'repo'만 있어도 되지만, 
        // 확실한 권한 확보를 위해 초기에는 둘 다 넣는 것을 추천합니다.
        // (사용자에게 동의 화면이 다시 뜰 것입니다)
        const SCOPE = "public_repo,delete_repo,workflow,user";

        window.location.href = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=${SCOPE}`;
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            {/* UI 코드는 기존과 동일 */}
            <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-200 max-w-sm w-full text-center space-y-8">
                <div className="space-y-2">
                    <div className="w-16 h-16 bg-gray-900 text-white rounded-xl flex items-center justify-center text-3xl font-black mx-auto shadow-md">
                        E
                    </div>
                    <h1 className="text-2xl font-black text-gray-800 tracking-widest">EGGIT</h1>
                    <p className="text-sm text-gray-500">당신의 커밋을 키워보세요 🐣</p>
                </div>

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
    );
};

export default LoginPage;