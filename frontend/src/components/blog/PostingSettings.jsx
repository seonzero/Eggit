export default function PostingSettings({
    repository,
    setRepository,
    filterPeriod,
    setFilterPeriod,
    savePath,
    setSavePath
}) {
    // TODO: 백엔드 API 연동
    // GET /blog/repositories - 블로그 레포지토리 목록
    // GET /commits?period={filterPeriod} - 커밋 히스토리

    const commits = [
        { hash: "a3f2c1b", message: "Add user authentication feature", date: "2 hours ago" },
        { hash: "b5e8d4a", message: "Fix navigation bug in sidebar", date: "5 hours ago" },
        { hash: "c9a7f2e", message: "Update README documentation", date: "1 day ago" },
        { hash: "d1b4c8f", message: "Refactor API endpoint handlers", date: "1 day ago" },
        { hash: "e6d2a9c", message: "Add unit tests for auth module", date: "2 days ago" },
        { hash: "f4c1e7b", message: "Optimize database queries", date: "2 days ago" },
        { hash: "g8a3d5f", message: "Update dependencies", date: "3 days ago" },
    ];

    return (
        <div className="w-80 bg-gray-50 p-4 flex flex-col gap-4 overflow-hidden">

            {/* Repository Selection Card */}
            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <h3 className="font-bold text-base mb-3 text-gray-800">Repository</h3>
                <select
                    value={repository}
                    onChange={(e) => setRepository(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                    <option value="">선택하세요</option>
                    <option value="my-tech-blog">my-tech-blog</option>
                    <option value="project-docs">project-docs</option>
                    <option value="coding-journal">coding-journal</option>
                </select>
            </div>

            {/* Filtering Card */}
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

            {/* Commit History Card - 확장 */}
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

            {/* Save Path Card */}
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
