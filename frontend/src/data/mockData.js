/**
 * 테스트용 Mock 데이터
 * 수정된 기획서 기반 - 코인/퀘스트/채팅 제거
 */

// 사용자 정보
export const mockUser = {
    userId: 1,
    username: "깃허브아이디",
    email: "developer@example.com",
    avatarUrl: "https://github.com/identicons/jasonlong.png",
    tokenExpiresAt: "2026-02-19T15:00:00Z"
};

// 캐릭터 성장 단계 (기획서: 알 → 애기 → 성인, 총 3단계)
export const GROWTH_STAGES = {
    EGG: { name: '알', minLevel: 1, maxLevel: 1 },
    BABY: { name: '애기', minLevel: 2, maxLevel: 5 },
    ADULT: { name: '성인', minLevel: 6, maxLevel: 10 }
};

// 캐릭터 및 성장 정보
export const mockAvatar = {
    avatarType: "BACKEND_WARRIOR",  // 성향 테스트 결과
    stage: "BABY",  // 현재 성장 단계: EGG, BABY, ADULT
    level: 3,
    exp: 65,
    maxExp: 100,
    statusMessage: "AI 코치: 오늘 커밋은 정말 멋졌어! 이 부분을 블로그로 정리해보는 건 어때? (경험치 +50)"
};

// 연동된 블로그 레포지토리 정보
export const mockBlog = {
    repoName: "my-dev-blog",
    blogType: "MAIN",
    lastSyncedCommit: "a1b2c3d4e5f6"
};

// 오늘의 커밋 수
export const mockTodayCommits = 3;

// 경험치 활동 내역 (기획서: 기록 활동으로 얻은 경험치 내역)
export const mockExpHistory = [
    { id: 1, action: "일일 커밋", exp: 100, date: "2026-01-19" },
    { id: 2, action: "블로그 글 작성", exp: 150, date: "2026-01-18" },
    { id: 3, action: "AI 회고 완료", exp: 50, date: "2026-01-17" }
];

// 친구 채팅 메시지
export const mockChatMessages = [
    { id: 1, username: "UserA", message: "오늘 커밋 했어?" },
    { id: 2, username: "UserB", message: "응! AI 회고 짱 편해." },
    { id: 3, username: "UserC", message: "스터디룸 들어와!" }
];

// 전체 사용자 데이터
export const mockUserData = {
    user: mockUser,
    avatar: mockAvatar,
    blog: mockBlog,
    todayCommits: mockTodayCommits,
    expHistory: mockExpHistory,
    chatMessages: mockChatMessages
};
