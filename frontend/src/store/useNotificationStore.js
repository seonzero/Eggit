import { create } from 'zustand';

/**
 * useNotificationStore
 * Decoupled Toast and Modal states to prevent state conflicts.
 */
const useNotificationStore = create((set) => ({
    // Toast State (Passive notifications)
    toast: {
        show: false,
        message: '',
        type: 'info',
        duration: 4000
    },

    // Modal State (Active confirmation dialogs)
    modal: {
        show: false,
        message: '',
        type: 'info',
        actionLabel: null,
        onAction: null
    },

    /**
     * Show a passive toast notification (top-right)
     */
    notify: (message, type = 'info', duration = 4000) => {
        set({
            toast: { show: true, message, type, duration }
        });
    },

    /**
     * Hide the current toast
     */
    hideToast: () => set((state) => ({
        toast: { ...state.toast, show: false }
    })),

    /**
     * Show an active confirmation modal (centered)
     */
    confirm: (message, onConfirm, actionLabel = '확인', type = 'info') => {
        set({
            modal: {
                show: true,
                message,
                type,
                actionLabel,
                onAction: async () => {
                    // Close immediately for better UX
                    set((state) => ({ modal: { ...state.modal, show: false } }));
                    // Then execute the action (it might call notify())
                    if (onConfirm) await onConfirm();
                }
            }
        });
    },

    /**
     * Hide the current modal without taking action
     */
    hideModal: () => set((state) => ({
        modal: { ...state.modal, show: false }
    }))
}));

export default useNotificationStore;
