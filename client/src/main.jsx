import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CasesProvider } from './context/CasesContext';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CasesProvider>
          <App />
        </CasesProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
