import useUserStore from '../store/useUserStore';

/**
 * 사용자 정보 컴포넌트
 * GitHub 프로필, 오늘의 커밋 수
 */
const UserInfoComponent = () => {
    const { user, todayCommits } = useUserStore();

    return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg border-2 border-violet-200">
            <div className="flex items-center gap-4">
                {/* 프로필 이미지 */}
                <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-violet-100 shadow-inner bg-gradient-to-br from-violet-50 to-white">
                    <img
                        src={user.avatarUrl}
                        alt={user.username}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%238b5cf6" width="100" height="100"/><text x="50" y="60" text-anchor="middle" fill="white" font-size="40">👤</text></svg>';
                        }}
                    />
                </div>

                {/* 사용자 정보 */}
                <div className="flex flex-col">
                    <span className="font-bold text-gray-800 text-base">
                        {user.username}
                    </span>
                    <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-gray-500">Today's Commits:</span>
                        <span className="text-sm font-bold text-violet-500">{todayCommits}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserInfoComponent;
