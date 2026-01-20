import { Bell, Settings } from 'lucide-react';

const Header = () => {
    return (
        <header className="sticky top-0 z-50 bg-white border-b-2 border-gray-200 shadow-sm h-16 px-6 md:px-8 flex items-center justify-between">
            {/* Left Space */}
            <div className="w-32 hidden md:block"></div>

            {/* Center Logo - Image Placeholder */}
            <div className="flex justify-center items-center">
                <div className="h-10 w-32 bg-gray-200 border-2 border-gray-300 border-dashed rounded flex items-center justify-center text-gray-400 text-xs font-bold">
                    [Logo Image]
                </div>
                {/* 실제 이미지 사용 시: <img src="/logo.png" alt="eggit" className="h-10" /> */}
            </div>

            {/* Right Utils */}
            <div className="w-32 flex justify-end items-center space-x-2">
                <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                    <Bell size={22} />
                </button>
                <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                    <Settings size={22} />
                </button>
            </div>
        </header>
    );
};

export default Header;
