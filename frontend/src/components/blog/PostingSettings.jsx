import { useState, useEffect } from 'react';
import axios from 'axios';

export default function PostingSettings({
    repository,
    setRepository,
    filterPeriod,
    setFilterPeriod,
    savePath,
    setSavePath
}) {
    const [repositories, setRepositories] = useState([]);
    const [commits, setCommits] = useState([]);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        // 백엔드 API 연동 - 레포지토리 목록
        axios.get(`${import.meta.env.VITE_API_URL}/blog/repositories`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => setRepositories(res.data.repositories))
            .catch(err => console.error("Repository load failed", err));
    }, []);

    useEffect(() => {
        if (!repository || !filterPeriod) return;
        const token = localStorage.getItem('access_token');

        // 백엔드 API 연동 - 커밋 히스토리
        axios.get(`${import.meta.env.VITE_API_URL}/commits`, {
            params: { period: filterPeriod, repository },
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => setCommits(res.data.commits))
            .catch(err => console.error("Commit load failed", err));
    }, [repository, filterPeriod]);

    return (
        <div className="w-80 bg-gray-50 p-4 flex flex-col gap-4 overflow-hidden">

            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <h3 className="font-bold text-base mb-3 text-gray-800">Repository</h3>
                <select
                    value={repository}
                    onChange={(e) => setRepository(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                    <option value="">선택하세요</option>
                    {repositories.map((repo) => (
                        <option key={repo.id} value={repo.id}>{repo.name}</option>
                    ))}
                </select>
            </div>

            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <h3 className="font-bold text-base mb-3 text-gray-800">Filter Period</h3>
                <select
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                    <option value="1d">Last 1 Day</option>
                    <option value="1w">Last 1 Week</option>
                    <option value="1m">Last 1 Month</option>
                </select>
            </div>

            <div className="flex-1 bg-white rounded-xl p-4 shadow-md border border-gray-200 flex flex-col min-h-0">
                <h3 className="font-bold text-base mb-3 text-gray-800">Commit History</h3>
                <div className="flex-1 border border-gray-300 rounded-lg overflow-hidden bg-gray-50">
                    <div className="text-xs h-full overflow-y-auto">
                        {commits.map((commit, idx) => (
                            <div
                                key={idx}
                                className="px-3 py-2.5 border-b border-gray-200 last:border-0 hover:bg-gray-100 cursor-pointer transition-colors"
                            >
                                <div className="font-mono text-blue-600 mb-1 font-semibold">{commit.hash}</div>
                                <div className="text-gray-700 mb-1">{commit.message}</div>
                                <div className="text-gray-500 text-xs">{commit.date}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <h3 className="font-bold text-base mb-3 text-gray-800">Save Path</h3>
                <input
                    type="text"
                    value={savePath}
                    onChange={(e) => setSavePath(e.target.value)}
                    placeholder="/posts/python"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
            </div>

        </div>
    );
}
