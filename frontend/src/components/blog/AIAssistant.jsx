import { useState } from "react";
import { 
    Sparkles, Lightbulb, BookOpen, Code, ArrowRight, Loader2 
} from "lucide-react";

export default function AIAssistant({
    // --- State ---
    isGenerating,
    aiRecommendations, // { topics: [], concepts: [], examples: [] }
    
    // --- Actions ---
    onApplyExample, // (code) => void : 에디터에 코드 삽입
    onApplyTopic    // (title) => void : 제목 설정
}) {
    if (!aiRecommendations && !isGenerating) {
        return (
            <div className="w-80 bg-gray-50 border-l border-gray-200 p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                    <Sparkles className="text-purple-500" size={32} />
                </div>
                <h3 className="text-gray-900 font-bold mb-2">AI Assistant</h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                    Select a source repository and click 
                    <span className="font-bold text-purple-600 mx-1">Generate Draft</span> 
                    to get AI-powered suggestions.
                </p>
            </div>
        );
    }

    if (isGenerating) {
        return (
            <div className="w-80 bg-gray-50 border-l border-gray-200 flex flex-col items-center justify-center h-full">
                <Loader2 className="animate-spin text-purple-600 mb-4" size={40} />
                <p className="text-gray-600 font-medium animate-pulse">Analyzing Code Context...</p>
                <p className="text-gray-400 text-xs mt-2">Checking Diffs, PRs & Structure</p>
            </div>
        );
    }

    const { recommended_topics, key_concepts, code_examples } = aiRecommendations;

    return (
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col h-full shadow-xl z-20 font-sans">
            
            {/* Header */}
            <div className="p-4 border-b border-purple-100 bg-purple-50 flex items-center gap-2">
                <Sparkles className="text-purple-600" size={18} />
                <h3 className="font-bold text-purple-900">AI Suggestions</h3>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                
                {/* 1. Recommended Topics */}
                {recommended_topics?.length > 0 && (
                    <Section title="Recommended Titles" icon={Lightbulb} color="text-yellow-500">
                        <div className="space-y-3">
                            {recommended_topics.map((topic, idx) => (
                                <div key={idx} className="group bg-yellow-50 p-3 rounded-lg border border-yellow-100 hover:border-yellow-300 transition-all cursor-pointer"
                                     onClick={() => onApplyTopic && onApplyTopic(topic.title)}>
                                    <h4 className="text-sm font-bold text-gray-800 mb-1 flex justify-between items-start">
                                        {topic.title}
                                        <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 text-yellow-600 transition-opacity" />
                                    </h4>
                                    <p className="text-xs text-gray-600 leading-snug">{topic.reason}</p>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* 2. Key Concepts */}
                {key_concepts?.length > 0 && (
                    <Section title="Key Concepts" icon={BookOpen} color="text-blue-500">
                        <div className="space-y-3">
                            {key_concepts.map((concept, idx) => (
                                <div key={idx} className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                        <h4 className="text-sm font-bold text-gray-800">{concept.name}</h4>
                                    </div>
                                    <p className="text-xs text-gray-600 leading-snug pl-3.5">
                                        {concept.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {/* 3. Code Examples */}
                {code_examples?.length > 0 && (
                    <Section title="Code Examples" icon={Code} color="text-green-600">
                        <div className="space-y-4">
                            {code_examples.map((example, idx) => (
                                <div key={idx} className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                                    <div className="p-2 bg-gray-100 border-b border-gray-200 flex justify-between items-center">
                                        <span className="text-xs font-bold text-gray-600 truncate max-w-[180px]">
                                            {example.title}
                                        </span>
                                        <button 
                                            onClick={() => onApplyExample && onApplyExample(example.code)}
                                            className="text-[10px] bg-white border border-gray-300 px-2 py-1 rounded hover:bg-gray-50 text-gray-600 font-medium transition-colors"
                                        >
                                            Insert
                                        </button>
                                    </div>
                                    <div className="p-2 overflow-x-auto">
                                        <pre className="text-[10px] font-mono text-gray-800 leading-relaxed">
                                            {example.code}
                                        </pre>
                                    </div>
                                    {example.description && (
                                        <div className="p-2 bg-green-50 border-t border-gray-200 text-[10px] text-green-800">
                                            💡 {example.description}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

            </div>
        </div>
    );
}

// --- UI Helper ---
const Section = ({ title, icon: Icon, color, children }) => (
    <div className="animate-fade-in-up">
        <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 ${color}`}>
            <Icon size={14} /> {title}
        </h4>
        {children}
    </div>
);