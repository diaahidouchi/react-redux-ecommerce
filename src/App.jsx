import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { fetchCategories, fetchProducts } from './redux/productsSlice';
import { fetchCart, fetchOrders } from './redux/cartSlice';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import Orders from './components/Orders';
import AdminDashboard from './components/AdminDashboard';
import './App.css';

function isAdminPath(pathname) {
  return pathname === '/admin' || pathname === '/admin/';
}

export default function App() {
  const dispatch = useDispatch();
  const { items: products, categories, loading, error } = useSelector((state) => state.products);

  const [currentView, setCurrentView] = useState(() =>
    isAdminPath(window.location.pathname) ? 'admin' : 'products'
  );
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const handlePopState = () => {
      setCurrentView(isAdminPath(window.location.pathname) ? 'admin' : 'products');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchCart());
    dispatch(fetchOrders());
  }, [dispatch]);

  const activeCategory = categories.includes(selectedCategory) ? selectedCategory : 'All';

  useEffect(() => {
    if (currentView !== 'products') return;

    const timer = setTimeout(() => {
      dispatch(fetchProducts({ category: activeCategory, search }));
    }, search ? 180 : 0);

    return () => clearTimeout(timer);
  }, [dispatch, currentView, activeCategory, search]);

  const navigateStoreView = (view) => {
    if (view === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (isAdminPath(window.location.pathname)) {
      window.history.pushState({}, '', '/');
    }
    setCurrentView(view);
  };

  if (currentView === 'admin') {
    return <AdminDashboard onBackToStore={() => navigateStoreView('products')} />;
  }

  return (
    <div className="store-app-shell">
      <Navbar
        currentView={currentView}
        setCurrentView={navigateStoreView}
        search={search}
        setSearch={setSearch}
      />

      <main className="store-main-container">
        {currentView === 'products' && (
          <div className="store-home-view">
            {/* Hero Showcase Section */}
            <section className="store-hero-banner-section">
              <div className="store-hero-content">
                <div className="store-hero-tag">
                  <Sparkles size={13} />
                  <span>Flagship 2026 Collection</span>
                </div>
                <h1 className="store-hero-heading">
                  Precision Acoustics &amp; Workspace Luxury
                </h1>
                <p className="store-hero-subtext">
                  Handpicked studio-grade headphones, tactile mechanical keyboards, and precision desk essentials crafted for discerning creators.
                </p>

                <div className="store-hero-cta-group">
                  <a href="#catalog" className="store-cta-primary">
                    <span>Shop All Products</span>
                    <ArrowRight size={15} />
                  </a>
                  <button
                    type="button"
                    className="store-cta-secondary"
                    onClick={() => navigateStoreView('orders')}
                  >
                    <span>Track Previous Orders</span>
                  </button>
                </div>

                <div className="store-hero-guarantees">
                  <div className="store-guarantee-chip">
                    <Truck size={14} />
                    <span>Express Dispatch</span>
                  </div>
                  <div className="store-guarantee-chip">
                    <ShieldCheck size={14} />
                    <span>2-Year Warranty</span>
                  </div>
                  <div className="store-guarantee-chip">
                    <RotateCcw size={14} />
                    <span>30-Day Guarantee</span>
                  </div>
                </div>
              </div>

              <div className="store-hero-visual">
                <img
                  src="/hero-banner.jpg"
                  alt="DiaaStore Premium Acoustics & Workspace"
                  className="store-hero-img"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&q=80';
                  }}
                />
                <div className="store-hero-overlay" />
                <div className="store-hero-floating-badge">
                  <span className="store-badge-glow" />
                  <div>
                    <strong>100% Genuine</strong>
                    <span>Verified Authentic</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Perks Row */}
            <section className="store-perks-row" aria-label="Store Benefits">
              <div className="store-perk-card">
                <div className="store-perk-icon">
                  <Truck size={22} />
                </div>
                <div className="store-perk-info">
                  <h4>Free Express Delivery</h4>
                  <p>Fast, insured doorstep delivery across Algeria on orders over DA 10,000.</p>
                </div>
              </div>

              <div className="store-perk-card">
                <div className="store-perk-icon">
                  <ShieldCheck size={22} />
                </div>
                <div className="store-perk-info">
                  <h4>2-Year Official Warranty</h4>
                  <p>Comprehensive manufacturer replacement and repair protection on all items.</p>
                </div>
              </div>

              <div className="store-perk-card">
                <div className="store-perk-icon">
                  <RotateCcw size={22} />
                </div>
                <div className="store-perk-info">
                  <h4>Hassle-Free Returns</h4>
                  <p>30-day inspection policy with dedicated customer exchange support.</p>
                </div>
              </div>

              <div className="store-perk-card">
                <div className="store-perk-icon">
                  <Headphones size={22} />
                </div>
                <div className="store-perk-info">
                  <h4>Dedicated Concierge</h4>
                  <p>Real-time customer care and order assistance via priority support.</p>
                </div>
              </div>
            </section>

            {/* Catalog Section Anchor */}
            <div id="catalog" className="store-catalog-header">
              <div>
                <h2 className="store-catalog-title">Curated Gear &amp; Inventory</h2>
                <p className="store-catalog-desc">
                  {search
                    ? `Showing search results for "${search}" (${products.length} item${products.length === 1 ? '' : 's'})`
                    : `Explore ${activeCategory === 'All' ? 'all categories' : activeCategory} (${products.length} available)`}
                </p>
              </div>

              {search && (
                <button
                  type="button"
                  className="store-btn-clear-search"
                  onClick={() => setSearch('')}
                >
                  Clear Search
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="store-category-bar" role="tablist" aria-label="Product categories">
              {categories.map((cat) => (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={activeCategory === cat}
                  className={`store-cat-pill ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Products Grid or State Feedback */}
            {error ? (
              <div className="store-empty-box">
                <p style={{ marginBottom: '12px', color: '#dc2626', fontWeight: 600 }}>
                  Could not load products: {error}
                </p>
                <button
                  type="button"
                  className="store-btn-primary"
                  onClick={() => dispatch(fetchProducts({ category: activeCategory, search }))}
                >
                  Retry Connection
                </button>
              </div>
            ) : loading && products.length === 0 ? (
              <div className="store-empty-box">
                <p>Loading curated catalog...</p>
              </div>
            ) : (
              <ProductList products={products} />
            )}
          </div>
        )}

        {currentView === 'cart' && (
          <Cart
            onContinueShopping={() => navigateStoreView('products')}
            onViewOrders={() => navigateStoreView('orders')}
          />
        )}

        {currentView === 'orders' && (
          <Orders onContinueShopping={() => navigateStoreView('products')} />
        )}
      </main>

      {/* High-End E-Commerce Footer */}
      <footer className="store-footer">
        <div className="store-footer-grid">
          <div className="store-footer-col brand-col">
            <div className="store-footer-brand">
              <img src="/logo.svg" alt="DiaaStore" className="store-footer-logo-img" />
              <span className="store-footer-brand-title">DiaaStore</span>
            </div>
            <p className="store-footer-tagline">
              Algeria&apos;s premier store for studio-grade acoustics, custom mechanical keyboards, and precision lifestyle accessories.
            </p>
            <div className="store-footer-contact">
              <span>Email: <strong>contact@diaastore.dz</strong></span>
              <span>Algiers, Algeria</span>
            </div>
          </div>

          <div className="store-footer-col">
            <h4 className="store-footer-heading">Collections</h4>
            <ul className="store-footer-list">
              <li><button type="button" onClick={() => { setSelectedCategory('Audio'); navigateStoreView('products'); }}>Studio Acoustics</button></li>
              <li><button type="button" onClick={() => { setSelectedCategory('Computing'); navigateStoreView('products'); }}>Computing &amp; Keyboards</button></li>
              <li><button type="button" onClick={() => { setSelectedCategory('Accessories'); navigateStoreView('products'); }}>Power &amp; Hubs</button></li>
              <li><button type="button" onClick={() => { setSelectedCategory('Wearables'); navigateStoreView('products'); }}>Smart Wearables</button></li>
              <li><button type="button" onClick={() => { setSelectedCategory('Gaming'); navigateStoreView('products'); }}>Pro Gaming Gear</button></li>
            </ul>
          </div>

          <div className="store-footer-col">
            <h4 className="store-footer-heading">Customer Care</h4>
            <ul className="store-footer-list">
              <li><button type="button" onClick={() => navigateStoreView('orders')}>Track Existing Order</button></li>
              <li><button type="button" onClick={() => navigateStoreView('cart')}>View Shopping Cart</button></li>
              <li><span>Shipping &amp; Delivery Policies</span></li>
              <li><span>2-Year Warranty Coverage</span></li>
              <li><span>Return &amp; Exchange Terms</span></li>
            </ul>
          </div>

          <div className="store-footer-col">
            <h4 className="store-footer-heading">Verified Quality</h4>
            <p className="store-footer-guarantee-text">
              All items in our catalog are 100% genuine, factory-sealed, and backed by a comprehensive 2-year warranty and express insured delivery.
            </p>
            <div className="store-payment-badges">
              <span className="store-pay-chip">Cash on Delivery</span>
              <span className="store-pay-chip">Express Dispatch</span>
              <span className="store-pay-chip">Direct Guarantee</span>
            </div>
          </div>
        </div>

        <div className="store-footer-bottom">
          <span>&copy; 2026 DiaaStore Inc. All rights reserved. Precision gear for professionals &amp; creators.</span>
          <div className="store-footer-sublinks">
            <span>Privacy Policy</span>
            <span>·</span>
            <span>Terms of Service</span>
            <span>·</span>
            <span>Warranty Policy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
