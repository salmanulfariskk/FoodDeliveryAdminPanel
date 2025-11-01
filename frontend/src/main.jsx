import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { BrowserRouter as Router } from 'react-router-dom';
import App from './App';
import {SidebarProvider} from './components/ui/sidebar';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <SidebarProvider className={'min-h-screen flex'}>
        <App />
      </SidebarProvider>
    </Router>
  </React.StrictMode>
);
