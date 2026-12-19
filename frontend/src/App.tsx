import { Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Store from './pages/Store';
import SearchBox from './components/SearchBox';
import ProductPage from './pages/ProductPage';

// Placeholder pages; we build the real ones in the next steps.; (deleted function store, function product page)
function NotFound() {
  return <h1>Page not found</h1>;
}

export default function App() {
  return (
    <div>
      <nav style={{ display: 'flex', gap: 16, padding: 16, alignItems: 'center' }}>
        <Link to="/">Home</Link>
        <Link to="/store">Store</Link>
        <SearchBox />
      </nav>

      <main style={{ padding: 16 }}>
        {/* Each Route shows its page when the URL matches the path. */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/store" element={<Store />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}