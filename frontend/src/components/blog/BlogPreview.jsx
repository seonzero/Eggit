import { AlertTriangle } from 'lucide-react';

export default function BlogPreview({
    blogTitle,
    blogDescription,
    themeColor,
    blogExists,
    onCreateBlog
}) {
    return (
        <div className="flex-1 p-6 flex flex-col gap-4 relative">
            {/* Preview Card */}
            <div className="flex-1 bg-white rounded-xl border border-gray-200 shadow-md overflow-hidden">
                <div className="border-b border-gray-200 px-4 py-3 bg-gray-50">
                    <h2 className="font-semibold">Blog Preview</h2>
                </div>
                <div className="p-6 overflow-y-auto h-full">
                    {/* Mock Blog Preview */}
                    <div className="max-w-4xl mx-auto">
                        <div className="text-center mb-8" style={{ color: themeColor }}>
                            <h1 className="text-3xl font-bold mb-2">
                                {blogTitle || 'Blog Name'}
                            </h1>
                            <p className="text-gray-600">
                                {blogDescription || 'Blog description will appear here...'}
                            </p>
                        </div>

                        {/* Mock Navigation */}
                        <div className="flex justify-center gap-6 mb-8 py-3 border-y border-gray-200" style={{ borderColor: themeColor + '40' }}>
                            <a href="#" className="text-sm" style={{ color: themeColor }}>Home</a>
                            <a href="#" className="text-sm text-gray-600">About</a>
                            <a href="#" className="text-sm text-gray-600">Projects</a>
                            <a href="#" className="text-sm text-gray-600">Links</a>
                            <a href="#" className="text-sm text-gray-600">Contact</a>
                        </div>

                        {/* Mock Posts */}
                        <div className="grid grid-cols-3 gap-6">
                            <div className="col-span-2 space-y-6">
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="border border-gray-200 rounded-lg p-4">
                                        <h3 className="font-semibold mb-1">
                                            {i === 1 ? 'Sample Post 1: Tech Blog Introduction' :
                                                i === 2 ? 'Sample Post 2: Project Update' :
                                                    i === 3 ? 'Sample Post 3: Tech Blog' :
                                                        'Sample Post 4: Tech Blog'}
                                        </h3>
                                        <div className="text-sm text-gray-500 mb-2">
                                            {i === 1 ? 'March 13, 2023' :
                                                i === 2 ? 'March 12, 2023' :
                                                    i === 3 ? 'March 11, 2023' :
                                                        'August 15, 2023'}
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua...
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div>
                                {/* Categories */}
                                <div className="border border-gray-200 rounded-lg p-4 mb-4">
                                    <h4 className="font-semibold mb-3">Categories</h4>
                                    <div className="space-y-1 text-sm text-gray-600">
                                        <div>Category 1</div>
                                        <div>Category 2</div>
                                        <div>Category 3</div>
                                    </div>
                                </div>

                                {/* Tags */}
                                <div className="border border-gray-200 rounded-lg p-4">
                                    <h4 className="font-semibold mb-3">Tags</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {['arm', 'bar', 'check', 'proman', 'project', 'dcs', 'i', 'api', 'tag'].map((tag, idx) => (
                                            <span key={idx} className="px-2 py-1 bg-gray-100 border border-gray-300 rounded text-xs">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Floating Warning & Button */}
            <div className="fixed bottom-8 right-8 flex flex-col items-end gap-2 w-64">
                {blogExists && (
                    <div className="w-full p-3 bg-red-50 border border-red-300 rounded-lg shadow-lg animate-fade-in">
                        <div className="flex gap-2 text-red-700 text-xs">
                            <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                            <span className="leading-tight">이미 블로그가 존재합니다. 새로 생성 시 기존 내용이 삭제됩니다.</span>
                        </div>
                    </div>
                )}

                <button
                    onClick={onCreateBlog}
                    disabled={blogExists}
                    className={`w-full py-2.5 px-4 rounded-lg font-semibold transition-all shadow-lg text-sm ${blogExists
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-xl hover:scale-105'
                        }`}
                >
                    Create Blog
                </button>
            </div>
        </div>
    );
}
