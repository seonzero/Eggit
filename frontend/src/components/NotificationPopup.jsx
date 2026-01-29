import { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info, UserPlus, Trash2 } from 'lucide-react';

/**
 * NotificationPopup Component
 * Replaces alert() with a beautiful popup notification
 * 
 * @param {Object} props
 * @param {boolean} props.show - Whether to show the notification
 * @param {string} props.message - The message to display
 * @param {string} props.type - Type of notification: 'success', 'error', 'info', 'friend', 'delete'
 * @param {function} props.onClose - Callback when notification is closed
 * @param {number} props.duration - Auto-close duration in ms (default: 4000)
 * @param {string} props.actionLabel - Optional label for an action button
 * @param {function} props.onAction - Optional callback for the action button
 */
const NotificationPopup = ({ show, message, type = 'info', onClose, duration = 4000, actionLabel, onAction }) => {
    useEffect(() => {
        if (show && duration > 0) {
            const timer = setTimeout(() => {
                onClose?.();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [show, duration, onClose]);

    if (!show) return null;

    const getTypeStyles = () => {
        switch (type) {
            case 'success':
                return {
                    bg: 'bg-green-50',
                    border: 'border-green-500',
                    icon: <CheckCircle className="text-green-500" size={24} />,
                    iconBg: 'bg-green-100'
                };
            case 'error':
                return {
                    bg: 'bg-red-50',
                    border: 'border-red-500',
                    icon: <AlertCircle className="text-red-500" size={24} />,
                    iconBg: 'bg-red-100'
                };
            case 'friend':
                return {
                    bg: 'bg-blue-50',
                    border: 'border-blue-500',
                    icon: <UserPlus className="text-blue-500" size={24} />,
                    iconBg: 'bg-blue-100'
                };
            case 'delete':
                return {
                    bg: 'bg-red-50',
                    border: 'border-red-400',
                    icon: <Trash2 className="text-red-500" size={24} />,
                    iconBg: 'bg-red-100'
                };
            default:
                return {
                    bg: 'bg-gray-50',
                    border: 'border-gray-500',
                    icon: <Info className="text-gray-500" size={24} />,
                    iconBg: 'bg-gray-100'
                };
        }
    };

    const styles = getTypeStyles();

    return (
        <div className="fixed top-6 right-6 z-[9999] animate-slide-down">
            <div className={`${styles.bg} ${styles.border} border-l-4 rounded-xl shadow-2xl p-4 pr-12 max-w-md min-w-[300px] relative`}>
                <div className="flex items-start gap-4">
                    <div className={`${styles.iconBg} p-2 rounded-lg flex-shrink-0`}>
                        {styles.icon}
                    </div>
                    <div className="flex-1 pt-1 space-y-3">
                        <p className="text-sm font-bold text-gray-800 leading-relaxed">
                            {message}
                        </p>
                        {actionLabel && (
                            <button
                                onClick={() => {
                                    onAction?.();
                                    onClose?.();
                                }}
                                className={`px-4 py-2 text-xs font-black rounded-lg transition-all shadow-md active:scale-95 text-white ${type === 'delete' || type === 'error' ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'
                                    }`}
                            >
                                {actionLabel}
                            </button>
                        )}
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 p-1 hover:bg-white/50 rounded-lg transition-colors"
                >
                    <X size={18} className="text-gray-400" />
                </button>
            </div>
        </div>
    );
};

export default NotificationPopup;
