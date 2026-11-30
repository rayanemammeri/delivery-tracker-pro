import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { DataProvider } from './hooks/data';
import { ConfirmProvider, ToastProvider } from './components/ui';
import { requestPersistence } from './db/repo';
import { cloudEnabled } from './cloud/supabase';
import { AuthProvider } from './cloud/auth';
import { Gate } from './cloud/Gate';
import './index.css';

registerSW({ immediate: true });
void requestPersistence();

// Application du livreur (celle qui existait déjà, inchangée).
const livreurApp = (
  <DataProvider>
    <App />
  </DataProvider>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <ConfirmProvider>
        {/* Sans configuration Supabase : mode personnel, exactement comme avant. */}
        {cloudEnabled ? (
          <AuthProvider>
            <Gate livreurApp={livreurApp} />
          </AuthProvider>
        ) : (
          livreurApp
        )}
      </ConfirmProvider>
    </ToastProvider>
  </React.StrictMode>,
);
