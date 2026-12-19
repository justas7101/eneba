import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiGet } from '../api';
import { formatPrice } from '../format';
import type { SearchResponse, SearchSuggestion } from '../types';

// Search field for the header, shown on every page.
export default function SearchBox() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [open, setOpen] = useState(false); // is the dropdown visible?
  const formRef = useRef<HTMLFormElement>(null);

  // Fetch suggestions 250 ms after the person stops typing.
  useEffect(() => {
    const query = text.trim();
    if (!query) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      apiGet<SearchResponse>('/api/search?q=' + encodeURIComponent(query))
        .then((data) => {
          if (!cancelled) setSuggestions(data.items);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 250);

    // Cleanup runs when `text` changes again: cancel the timer and ignore the old answer.
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);

  // Close the dropdown when the person clicks anywhere outside the search box.
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Enter pressed: show the full results in the Store.
  function submit(event: FormEvent) {
    event.preventDefault();
    const query = text.trim();
    if (!query) return;
    setOpen(false);
    navigate('/store?search=' + encodeURIComponent(query));
  }

  // A suggestion was clicked: close the dropdown and clear the field.
  function pickSuggestion() {
    setOpen(false);
    setText('');
  }

  const showDropdown = open && text.trim() !== '' && suggestions.length > 0;

  return (
    <form ref={formRef} onSubmit={submit} style={{ position: 'relative', marginLeft: 'auto' }}>
      <input
        placeholder="Search games..."
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        style={{ width: 240 }}
      />

      {showDropdown && (
        <ul
          style={{
            position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10,
            margin: 0, padding: 0, listStyle: 'none',
            background: 'white', color: 'black', border: '1px solid #ccc',
          }}
        >
          {suggestions.map((item) => (
            <li key={item.id}>
              <Link
                to={`/product/${item.id}`}
                onClick={pickSuggestion}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8, textDecoration: 'none', color: 'inherit' }}
              >
                <span>{item.name}</span>
                <span>{formatPrice(item.price_cents)}</span>
              </Link>
            </li>
          ))}
          <li style={{ padding: 8, borderTop: '1px solid #ccc' }}>
            <button type="submit" style={{ width: '100%' }}>
              See all results for "{text.trim()}"
            </button>
          </li>
        </ul>
      )}
    </form>
  );
}