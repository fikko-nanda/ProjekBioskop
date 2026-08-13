import { toast } from 'sonner';

export const showAlert = {
  success: (message: string) => {
    toast.success(message);
  },
  error: (message: string) => {
    toast.error(message);
  },
  info: (message: string) => {
    toast.info(message);
  },
  warning: (message: string) => {
    toast.warning(message);
  },
  confirm: (title: string, message: string): Promise<boolean> => {
    return new Promise((resolve) => {
      toast(title, {
        description: message,
        duration: Infinity, // Toast tidak akan hilang otomatis sampai direspons
        action: {
          label: 'Ya, Hapus',
          onClick: () => resolve(true),
        },
        cancel: {
          label: 'Batal',
          onClick: () => resolve(false),
        },
        onDismiss: () => resolve(false),
      });
    });
  },
};