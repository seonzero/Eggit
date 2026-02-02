import { create } from 'zustand';
import apiClient from '../utils/apiClient'; // axios 인스턴스라고 가정

const useDeploymentStore = create((set, get) => ({
  // status: 'idle' | 'loading' | 'success' | 'error'
  deployStatus: 'idle',
  deployMessage: '',
  taskId: null,
  pollInterval: null, // 인터벌 ID 저장용

  // 1. 배포 요청 시작 (Task ID 저장)
  startDeploy: (taskId) => {
    set({ 
      deployStatus: 'loading', 
      deployMessage: '열심히 알을 깨고 있어요! (Git Push 중...) 🥚🔨',
      taskId: taskId 
    });
    // 폴링 시작
    get().startPolling(taskId);
  },

  // 2. 폴링 로직 (핵심)
  startPolling: (taskId) => {
    // 혹시 기존 인터벌이 있다면 제거
    if (get().pollInterval) clearInterval(get().pollInterval);

    const intervalId = setInterval(async () => {
      try {
        const res = await apiClient.get(`/blog/tasks/${taskId}`);
        const { status, result, error } = res.data;

        // Celery 상태에 따른 분기 처리
        if (status === 'SUCCESS') {
          clearInterval(get().pollInterval);
          set({ 
            deployStatus: 'success', 
            deployMessage: '짜잔! 블로그가 세상에 나왔어요! 🎉',
            pollInterval: null
          });
        } else if (status === 'FAILURE' || status === 'REVOKED') {
          clearInterval(get().pollInterval);
          set({ 
            deployStatus: 'error', 
            deployMessage: `오류가 발생했어요: ${error || 'Unknown Error'} 😢`,
            pollInterval: null
          });
        } else {
          // PENDING, STARTED, RETRY 등...
          // 메시지를 조금씩 바꿔주면 더 생동감 있음
          set({ deployMessage: '깃허브로 날아가는 중... 슝슝 ✈️' });
        }
      } catch (err) {
        console.error("Polling error:", err);
        // 네트워크 에러 등 발생 시 일단 멈춤
        clearInterval(get().pollInterval);
        set({ deployStatus: 'error', deployMessage: '서버와 연결이 끊어졌어요.', pollInterval: null });
      }
    }, 3000); // 3초마다 체크

    set({ pollInterval: intervalId });
  },

  // 상태 초기화
  resetStatus: () => {
    const { pollInterval } = get();
    if (pollInterval) clearInterval(pollInterval);
    set({ deployStatus: 'idle', deployMessage: '', taskId: null, pollInterval: null });
  },
}));

export default useDeploymentStore;