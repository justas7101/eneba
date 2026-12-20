import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import RequireAuth from './components/RequireAuth';
import SearchBox from './components/SearchBox';
import AuthPage from './pages/AuthPage';
import Home from './pages/Home';
import ProductPage from './pages/ProductPage';
import Store from './pages/Store';
import { useCart } from './CartContext';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderPage from './pages/OrderPage';

// Placeholder pages; the real ones come in the next steps.
function Orders() {
  return <h1>Order history</h1>;
}

function NotFound() {
  return <h1>Page not found</h1>;
}

export default function App() {
  const { user, logout } = useAuth();
  const { count } = useCart();

  return (
    <div>
      <nav style={{ display: 'flex', gap: 16, padding: 16, alignItems: 'center' }}>
        <Link to="/">Home</Link>
        <Link to="/store">Store</Link>
        <SearchBox />
        <Link to="/cart">Cart ({count})</Link>

        {/* The right side of the header depends on whether someone is signed in. */}
        {user ? (
          <>
            <Link to="/orders">My orders</Link>
            <span>{user.email}</span>
            <button onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>

      <main style={{ padding: 16 }}>
        {/* Each Route shows its page when the URL matches the path. */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/store" element={<Store />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          {/* Signed-in only: RequireAuth redirects everyone else to /login. */}
          <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><OrderPage /></RequireAuth>} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}