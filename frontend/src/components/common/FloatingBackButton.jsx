import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function FloatingBackButton() {
    const navigate = useNavigate();

    return (
        <button
            onClick={() => navigate('/')}
            className="fixed bottom-14 right-8 z-50 w-12 h-12 bg-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center text-gray-700 hover:text-blue-600 hover:scale-110 border border-gray-200"
            title="메인으로 돌아가기"
        >
            <ArrowLeft size={20} />
        </button>
    );
}
