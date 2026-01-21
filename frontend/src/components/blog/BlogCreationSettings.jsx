export default function BlogCreationSettings({
    repositoryName,
    setRepositoryName,
    blogTemplate,
    setBlogTemplate,
    themeHue,
    setThemeHue,
    themeColor,
    nickname,
    setNickname,
    blogTitle,
    setBlogTitle,
    blogDescription,
    setBlogDescription,
    email,
    setEmail
}) {
    // TODO: 백엔드 API 연동
    // GET /blog/check - 블로그 존재 여부 확인
    // POST /blog/create - 블로그 생성

    return (
        <div className="w-96 bg-gray-50 p-6 flex flex-col gap-4 overflow-y-auto">

            {/* Repository Settings Card */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-800">Repository Settings</h3>

                <div className="mb-4">
                    <label className="block text-sm font-medium mb-2 text-gray-700">Repository Name</label>
                    <input
                        type="text"
                        value={repositoryName}
                        onChange={(e) => setRepositoryName(e.target.value)}
                        placeholder="my-blog"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Blog Template</label>
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                            <input
                                type="radio"
                                name="template"
                                value="tech"
                                checked={blogTemplate === 'tech'}
                                onChange={(e) => setBlogTemplate(e.target.value)}
                                className="w-4 h-4 text-blue-600"
                            />
                            <span className="text-sm">Personal Tech Blog (Main)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                            <input
                                type="radio"
                                name="template"
                                value="docs"
                                checked={blogTemplate === 'docs'}
                                onChange={(e) => setBlogTemplate(e.target.value)}
                                className="w-4 h-4 text-blue-600"
                            />
                            <span className="text-sm">Project Documentation (Docs)</span>
                        </label>
                    </div>
                </div>
            </div>

            {/* Theme Settings Card */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-800">Theme Settings</h3>

                <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Theme Color</label>
                    <div className="flex items-center gap-3">
                        <div className="flex-1 relative">
                            <div
                                className="h-6 rounded-full relative"
                                style={{
                                    background: 'linear-gradient(to right, hsl(0, 70%, 50%), hsl(60, 70%, 50%), hsl(120, 70%, 50%), hsl(180, 70%, 50%), hsl(240, 70%, 50%), hsl(300, 70%, 50%), hsl(360, 70%, 50%))'
                                }}
                            >
                                <input
                                    type="range"
                                    min="0"
                                    max="360"
                                    value={themeHue}
                                    onChange={(e) => setThemeHue(parseInt(e.target.value))}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-gray-800 rounded-full pointer-events-none shadow-md"
                                    style={{ left: `calc(${(themeHue / 360) * 100}% - 8px)` }}
                                />
                            </div>
                        </div>
                        <div
                            className="w-10 h-10 rounded-lg border-2 border-gray-300 flex-shrink-0 shadow-sm"
                            style={{ backgroundColor: themeColor }}
                        />
                    </div>
                </div>
            </div>

            {/* Blog Information Card */}
            <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-800">Blog Information</h3>

                <div className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Nickname</label>
                        <input
                            type="text"
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            placeholder="Your nickname"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Blog Title</label>
                        <input
                            type="text"
                            value={blogTitle}
                            onChange={(e) => setBlogTitle(e.target.value)}
                            placeholder="My Tech Blog"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Description</label>
                        <textarea
                            value={blogDescription}
                            onChange={(e) => setBlogDescription(e.target.value)}
                            placeholder="A blog about my coding journey..."
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">Email (Optional)</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="email@example.com"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                </div>
            </div>

        </div>
    );
}
