import {
    Bold,
    Italic,
    Underline,
    Link,
    Code,
    List,
    ListOrdered,
    AlignLeft,
} from "lucide-react";

export default function MarkdownEditor({
    category,
    setCategory,
    postTitle,
    setPostTitle,
    markdownContent,
    setMarkdownContent
}) {
    return (
        <div className="flex-1 bg-gray-50 p-4 flex">

            {/* Single Unified Card */}
            <div className="flex-1 bg-white rounded-xl shadow-md border border-gray-200 flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                    <h3 className="font-bold text-lg text-gray-800">Markdown Editor</h3>
                </div>

                {/* Toolbar */}
                <div className="px-4 py-2 flex items-center gap-1 border-b border-gray-200 bg-gray-50">
                    <select className="px-2 py-1 border border-gray-300 rounded-lg text-sm bg-white">
                        <option>Markdown</option>
                    </select>
                    <select className="px-2 py-1 border border-gray-300 rounded-lg text-sm ml-2 bg-white">
                        <option>Format</option>
                    </select>
                    <button className="p-1.5 hover:bg-gray-100 rounded-lg ml-2">...</button>
                    <div className="w-px h-6 bg-gray-300 mx-2" />
                    {[
                        { Icon: Bold, title: "Bold" },
                        { Icon: Italic, title: "Italic" },
                        { Icon: Underline, title: "Underline" },
                        { Icon: Link, title: "Link" },
                        { Icon: Code, title: "Code" },
                        { Icon: List, title: "Bullet List" },
                        { Icon: ListOrdered, title: "Numbered List" },
                        { Icon: AlignLeft, title: "Align" }
                    ].map(({ Icon, title }, idx) => (
                        <button key={idx} className="p-1.5 hover:bg-gray-100 rounded-lg" title={title}>
                            <Icon size={18} />
                        </button>
                    ))}
                </div>

                {/* Category & Title */}
                <div className="px-4 py-3 border-b border-gray-200 bg-white">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium mb-2 text-gray-700">Category</label>
                            <input
                                type="text"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                placeholder="e.g., Python, React"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>
                        <div className="flex-[2]">
                            <label className="block text-sm font-medium mb-2 text-gray-700">Title</label>
                            <input
                                type="text"
                                value={postTitle}
                                onChange={(e) => setPostTitle(e.target.value)}
                                placeholder="Post Title"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Editor Content */}
                <div className="flex-1 p-4 overflow-hidden bg-white">
                    <textarea
                        value={markdownContent}
                        onChange={(e) => setMarkdownContent(e.target.value)}
                        className="w-full h-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none"
                        placeholder="Write your markdown content here..."
                    />
                </div>

            </div>
        </div>
    );
}
