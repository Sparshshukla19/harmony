import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Toast from '../components/ui/Toast.jsx';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setItems((list) => list.filter((i) => i.id !== id)), []);

  /** toast('Saved', 'success' | 'error' | 'info') */
  const toast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = ++idRef.current;
      setItems((list) => [...list.slice(-2), { id, message, type }]);
      setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Toast items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
