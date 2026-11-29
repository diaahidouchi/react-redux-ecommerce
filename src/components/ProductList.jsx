import React from 'react';
import { Package } from 'lucide-react';
import ProductCard from './ProductCard';

export default function ProductList({ products }) {
  if (products.length === 0) {
    return (
      <div className="store-empty-box">
        <div className="store-empty-icon">
          <Package size={36} />
        </div>
        <h3>No Products Available</h3>
        <p>No products match your current search or category filter. Try clearing your filters or search for something else.</p>
      </div>
    );
  }

  return (
    <div className="store-product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
