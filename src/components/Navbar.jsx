import React from 'react';
import { useSelector } from 'react-redux';

export default function Navbar({ currentView, setCurrentView, search, setSearch }) {
  const cartItems = useSelector((state) => state.cart.cartItems);
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="navbar">
      <div className="brand" onClick={() => setCurrentView('products')}>
        DiaaStore
      </div>

      {currentView === 'products' && (
        <input
          type="text"
          className="search-input"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}

      <div className="nav-links">
        <button
          className={currentView === 'products' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setCurrentView('products')}
        >
          Products
        </button>
        <button
          className={currentView === 'cart' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setCurrentView('cart')}
        >
          Cart ({totalCount})
        </button>
      </div>
    </header>
  );
}
