import React, { useState } from 'react';
import { PRODUCTS, CATEGORIES } from './data/products';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import './App.css';

export default function App() {
  const [currentView, setCurrentView] = useState('products');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');

  const filteredProducts = PRODUCTS.filter((product) => {
    const matchesCategory =
      selectedCategory === 'All' || product.category === selectedCategory;
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="container">
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        search={search}
        setSearch={setSearch}
      />

      <main className="content">
        {currentView === 'products' ? (
          <div>
            <div className="category-bar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={selectedCategory === cat ? 'cat-btn active' : 'cat-btn'}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <ProductList products={filteredProducts} />
          </div>
        ) : (
          <Cart onContinueShopping={() => setCurrentView('products')} />
        )}
      </main>
    </div>
  );
}
