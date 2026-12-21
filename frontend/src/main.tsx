import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import './styles.css';

// BrowserRouter lets the app use real URLs (/store, /product/1) without page reloads.
// AuthProvider makes the login state available to every component inside it.
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <AuthProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </AuthProvider>
  </BrowserRouter>
);