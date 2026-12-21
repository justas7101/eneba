import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';
import RequireAuth from './components/RequireAuth';
import SearchBox from './components/SearchBox';
import AuthPage from './pages/AuthPage';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Home from './pages/Home';
import OrderPage from './pages/OrderPage';
import Orders from './pages/Orders';
import ProductPage from './pages/ProductPage';
import Store from './pages/Store';

function NotFound() {
  return <h1>Page not found</h1>;
}

export default function App() {
  const { user, logout } = useAuth();
  const { count } = useCart();

  return (
    <div>
      <header className="site-header">
        {/* Top row: logo, search, account links */}
        <div className="container header-main">
          <Link to="/" className="logo">gamekeys</Link>
          <SearchBox />

          <div className="header-actions">
            <Link to="/cart">Cart ({count})</Link>
            {/* The right side depends on whether someone is signed in. */}
            {user ? (
              <>
                <Link to="/orders">My orders</Link>
                <span className="muted">{user.email}</span>
                <button onClick={logout}>Log out</button>
              </>
            ) : (
              <span>
                <Link to="/login">Log in</Link> | <Link to="/register">Register</Link>
              </span>
            )}
          </div>
        </div>

        {/* Second row: shortcuts into the Store */}
        <nav className="subnav">
          <div className="container">
            <Link to="/store">All games</Link>
            <Link to="/store?sort=price_asc">Cheapest first</Link>
            <Link to="/store?sort=newest">New releases</Link>
          </div>
        </nav>
      </header>

      <main className="container">
        {/* Each Route shows its page when the URL matches the path. */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/store" element={<Store />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/cart" element={<Cart />} />
          {/* Signed-in only: RequireAuth redirects everyone else to /login. */}
          <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><OrderPage /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}