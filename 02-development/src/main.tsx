import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { apiClient } from './api/client';
import { useAuthStore } from './store/authStore';
import './styles/global.css';

// Set up auth interceptor
apiClient.setOnUnauthorized(() => {
  useAuthStore.getState().logout();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);