import React from 'react';
import { useSelector } from 'react-redux';
import {
  PackageCheck,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';

export default function Navbar({ currentView, setCurrentView, search, setSearch }) {
  const cartItems = useSelector((state) => state.cart.cartItems);
  const orders = useSelector((state) => state.cart.orders);
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="store-navbar-wrapper">
      <div className="store-topbar-banner">
        <div className="store-topbar-content">
          <span>✨ <strong>Exclusive Launch:</strong> Free Express Delivery across Algeria on all orders over DA 10,000</span>
          <span className="store-topbar-tag">Official 2-Year Warranty</span>
        </div>
      </div>

      <div className="store-navbar">
        <div className="store-nav-container">
          <div className="store-brand" onClick={() => setCurrentView('products')}>
            <img src="/logo.svg" alt="DiaaStore" className="store-brand-logo-img" />
            <div className="store-brand-info">
              <span className="store-brand-name">DiaaStore</span>
              <span className="store-brand-sub">Premium Gear & Acoustics</span>
            </div>
          </div>

          {currentView === 'products' && (
            <div className="store-search-box">
              <Search size={16} className="store-search-ico" />
              <input
                type="text"
                className="store-search-input"
                placeholder="Search headphones, keyboards, displays..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="store-search-clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          <nav className="store-nav-actions" aria-label="Store Navigation">
            <button
              type="button"
              className={`store-nav-link ${currentView === 'products' ? 'active' : ''}`}
              onClick={() => setCurrentView('products')}
            >
              <span>Catalog</span>
            </button>

            <button
              type="button"
              className={`store-nav-link ${currentView === 'orders' ? 'active' : ''}`}
              onClick={() => setCurrentView('orders')}
            >
              <PackageCheck size={16} />
              <span>Track Orders</span>
              {orders.length > 0 && <span className="store-badge-count neutral">{orders.length}</span>}
            </button>

            <button
              type="button"
              className={`store-nav-link cart-btn ${currentView === 'cart' ? 'active' : ''}`}
              onClick={() => setCurrentView('cart')}
            >
              <ShoppingCart size={16} />
              <span>Cart</span>
              {totalCount > 0 && <span className="store-badge-count primary">{totalCount}</span>}
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
