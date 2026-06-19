import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { KanbanProvider } from './context/KanbanContext';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <KanbanProvider>
      <App />
    </KanbanProvider>
  </React.StrictMode>
);
