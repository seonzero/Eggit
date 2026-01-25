import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Play, Terminal, FileJson, FileCode, GitBranch, Activity, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import useRepoStore from '../store/useRepoStore'; // [New] 레포지토리 스토어 임포트

const AiDebugConsole = () => {
  // --- State ---
  const [formData, setFormData] = useState({
    token: '', 
    target_repo: '',
    branch: 'main',
    // datetime-local 입력창을 위해 'YYYY-MM-DDTHH:mm' 형식으로 초기화
    start_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    end_date: new Date().toISOString().slice(0, 16),
    user_intent: '트러블 슈팅 위주로 작성해줘'
  });

  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('raw'); 
  const logEndRef = useRef(null);

  // [New] 레포지토리 스토어 연동
  const { repos, fetchRepos, isLoading: isRepoLoading } = useRepoStore();

  useEffect(() => {
    // 1. 토큰 자동 로드
    const storedToken = localStorage.getItem('access_token'); 
    if (storedToken) {
      setFormData(prev => ({ ...prev, token: storedToken }));
    }

    // 2. [New] 레포지토리 목록 자동 로드
    fetchRepos();
  }, [fetchRepos]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // --- Handlers ---
  const addLog = (msg, type = 'info') => {
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg, type }]);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // [New] 레포지토리 선택 핸들러
  const handleRepoSelect = (e) => {
    const selectedRepo = e.target.value;
    setFormData(prev => ({ ...prev, target_repo: selectedRepo }));
  };

  const handleRun = async () => {
    if (!formData.token) {
      alert("GitHub Access Token이 필요합니다.");
      return;
    }
    // [중요] target_repo 형식 검사 힌트 제공
    if (!formData.target_repo || !formData.target_repo.includes('/')) {
        alert("Repository 형식은 'username/repo-name' 이어야 합니다.");
        return;
    }

    setLoading(true);
    setResult(null);
    setLogs([]);
    setActiveTab('logs'); 
    
    addLog("🚀 AI 분석 요청 시작...", 'info');

    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
      const config = { headers: { Authorization: `Bearer ${formData.token}` } };
      
      // [FIX] Body에 token 포함되지 않도록 명시적 객체 생성
      const payload = {
        target_repo: formData.target_repo,
        branch: formData.branch,
        start_date: new Date(formData.start_date).toISOString(),
        end_date: new Date(formData.end_date).toISOString(),
        user_intent: formData.user_intent
      };

      addLog(`📡 POST Request Payload: ${JSON.stringify(payload)}`, 'info');

      // 1. Trigger
      const triggerRes = await axios.post(`${API_BASE_URL}/blog/posts/generate`, payload, config);
      const { task_id } = triggerRes.data;
      
      addLog(`✅ Task Queue 등록 완료. Task ID: ${task_id}`, 'success');
      addLog("⏳ 결과 폴링 시작 (2초 간격)...", 'warning');

      // 2. Polling
      const intervalId = setInterval(async () => {
        try {
          const statusRes = await axios.get(`${API_BASE_URL}/blog/tasks/${task_id}`, config);
          const { status, result, error } = statusRes.data;

          addLog(`🔄 상태: ${status}`, 'info');

          if (status === 'SUCCESS') {
            clearInterval(intervalId);
            setResult(result);
            addLog("🎉 분석 완료! 결과를 확인하세요.", 'success');
            setLoading(false);
            setActiveTab('tree'); 
          } else if (status === 'FAILURE') {
            clearInterval(intervalId);
            addLog(`❌ 작업 실패 (Worker Error): ${error}`, 'error');
            setLoading(false);
          }
        } catch (pollErr) {
          addLog(`⚠️ 폴링 에러: ${pollErr.message}`, 'error');
        }
      }, 2000);

    } catch (err) {
      setLoading(false);
      
      // [FIX] 422 에러 상세 내용 출력
      if (err.response && err.response.status === 422) {
        const validationErrors = err.response.data.detail;
        addLog(`❌ 유효성 검사 실패 (422):`, 'error');
        if (Array.isArray(validationErrors)) {
            validationErrors.forEach(e => {
                addLog(`   - Field: ${e.loc.join('.')} | Msg: ${e.msg}`, 'error');
            });
        } else {
            addLog(`   - ${JSON.stringify(validationErrors)}`, 'error');
        }
      } else {
        addLog(`❌ API 요청 실패: ${err.response?.data?.detail || err.message}`, 'error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="p-3 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-200">
            <Activity className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Context & Input Debugger</h1>
            <p className="text-gray-500 text-sm">백엔드(GithubClient)가 수집한 데이터 구조를 시각화합니다.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* --- Left: Settings Panel --- */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Terminal size={18} /> Configuration
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">GitHub Token</label>
                  <input 
                    type="password" name="token" 
                    value={formData.token} onChange={handleChange} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="ghp_..." 
                  />
                </div>

                {/* [New] Repository Select with Refresh */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Target Repository</label>
                  <div className="relative">
                    <select 
                        name="target_repo"
                        value={formData.target_repo}
                        onChange={handleRepoSelect}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm appearance-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                        <option value="" disabled>Select a repository</option>
                        {isRepoLoading ? (
                            <option disabled>Loading repositories...</option>
                        ) : (
                            repos.map((repo) => (
                                <option key={repo.id} value={repo.full_name}>
                                    {repo.name} ({repo.private ? 'Private' : 'Public'})
                                </option>
                            ))
                        )}
                    </select>
                    {/* Refresh Button */}
                    <button 
                        onClick={() => fetchRepos()} 
                        className={`absolute right-3 top-2.5 text-gray-400 hover:text-indigo-500 transition-colors ${isRepoLoading ? 'animate-spin' : ''}`}
                        title="Reload Repositories"
                        disabled={isRepoLoading}
                    >
                        <RefreshCw size={16} />
                    </button>
                  </div>
                  {repos.length === 0 && !isRepoLoading && (
                      <p className="text-[10px] text-red-500 mt-1">No repositories found. Check your token.</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Start Date</label>
                    <input 
                      type="datetime-local" name="start_date" 
                      value={formData.start_date} onChange={handleChange} 
                      className="w-full px-2 py-2 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">End Date</label>
                    <input 
                      type="datetime-local" name="end_date" 
                      value={formData.end_date} onChange={handleChange} 
                      className="w-full px-2 py-2 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">User Intent</label>
                  <textarea 
                    name="user_intent" 
                    value={formData.user_intent} onChange={handleChange} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none h-24"
                  />
                </div>

                <button 
                  onClick={handleRun} 
                  disabled={loading}
                  className={`w-full py-3 rounded-lg font-bold text-white shadow transition-all flex items-center justify-center gap-2
                    ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-md'}
                  `}
                >
                  {loading ? <Clock className="animate-spin" size={18}/> : <Play size={18}/>}
                  {loading ? 'Analyzing...' : 'Generate Context'}
                </button>
              </div>
            </div>

            {/* Logs Panel */}
            <div className="bg-gray-900 rounded-xl shadow-sm border border-gray-800 p-4 h-64 overflow-hidden flex flex-col">
                <h3 className="text-gray-400 text-xs font-bold uppercase mb-2 flex items-center gap-2">
                    <Terminal size={14}/> System Logs
                </h3>
                <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 font-mono text-xs space-y-1">
                    {logs.length === 0 && <p className="text-gray-600 italic">Ready to start...</p>}
                    {logs.map((log, i) => (
                        <div key={i} className="flex gap-2">
                            <span className="text-gray-500 shrink-0">[{log.time}]</span>
                            <span className={
                                log.type === 'error' ? 'text-red-400' : 
                                log.type === 'success' ? 'text-green-400' : 
                                log.type === 'warning' ? 'text-yellow-400' : 'text-gray-300'
                            }>
                                {log.msg}
                            </span>
                        </div>
                    ))}
                    <div ref={logEndRef} />
                </div>
            </div>
          </div>

          {/* --- Right: Results Panel --- */}
          <div className="lg:col-span-2 flex flex-col h-[calc(100vh-8rem)]">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full overflow-hidden">
                
                {/* Tabs */}
                <div className="flex border-b border-gray-200 bg-gray-50">
                    <button onClick={() => setActiveTab('tree')} className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'tree' ? 'bg-white border-t-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                        <GitBranch size={16}/> Project Tree
                    </button>
                    <button onClick={() => setActiveTab('pr')} className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'pr' ? 'bg-white border-t-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                        <Activity size={16}/> PR Context
                    </button>
                    <button onClick={() => setActiveTab('diff')} className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'diff' ? 'bg-white border-t-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                        <FileCode size={16}/> Commit Diffs
                    </button>
                    <button onClick={() => setActiveTab('raw')} className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'raw' ? 'bg-white border-t-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                        <FileJson size={16}/> Raw JSON
                    </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-auto bg-[#1e1e1e] text-gray-300 p-4 font-mono text-sm leading-relaxed">
                    {!result ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-500">
                            {logs.length > 0 && logs[logs.length-1].type === 'error' ? 
                                <><AlertCircle size={48} className="mb-4 text-red-500 opacity-50"/><p className="text-red-400">Error occurred. Check logs.</p></> : 
                                <><Activity size={48} className="mb-4 opacity-20"/><p>Waiting for analysis results...</p></>
                            }
                        </div>
                    ) : (
                        <>
                            {activeTab === 'tree' && (
                                <pre className="whitespace-pre">{result.project_structure || "No tree data available."}</pre>
                            )}
                            {activeTab === 'pr' && (
                                <pre className="whitespace-pre-wrap">{result.pr_background || "No PR context found."}</pre>
                            )}
                            {activeTab === 'diff' && (
                                <pre className="whitespace-pre-wrap">{result.commit_diffs || "No diffs found."}</pre>
                            )}
                            {activeTab === 'raw' && (
                                <pre className="whitespace-pre-wrap text-xs text-green-400">
                                    {JSON.stringify(result, null, 2)}
                                </pre>
                            )}
                        </>
                    )}
                </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AiDebugConsole;