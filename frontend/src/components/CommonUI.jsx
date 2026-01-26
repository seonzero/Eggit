/**
 * 공통 패널 컴포넌트
 */
export const Panel = ({ title, children, className = "", headerAction }) => (
    <div className={`bg-white border-2 border-gray-300 shadow-sm flex flex-col ${className}`}>
        {title && (
            <div className="px-5 py-3  border-b-2 border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-gray-800 text-lg">{title}</h3>
                {headerAction}
            </div>
        )}
        <div className="flex-1 p-5 overflow-auto">
            {children}
        </div>
    </div>
);

/**
 * 공통 액션 버튼 컴포넌트
 */
export const ActionButton = ({ icon: Icon, label, primary = false, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center justify-center space-x-3 py-4 px-4 border-2 rounded-lg transition-all
    ${primary
                ? 'border-gray-800 bg-gray-800 text-white hover:bg-gray-700'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400'} 
    `}
    >
        {Icon && <Icon size={20} />}
        <span className="font-bold text-base">{label}</span>
    </button>
);
