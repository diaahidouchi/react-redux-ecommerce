import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { AlertCircle, Check, ShoppingBag } from 'lucide-react';
import { addToCart } from '../redux/cartSlice';

function formatDA(value) {
  const num = Number(value) || 0;
  return `DA ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const [added, setAdded] = useState(false);
  const stockNum = product.stock ?? 0;
  const isOut = stockNum <= 0;
  const isLow = stockNum > 0 && stockNum <= 5;

  const handleAdd = async () => {
    if (isOut) return;
    const result = await dispatch(addToCart(product));
    if (addToCart.fulfilled.match(result)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
    }
  };

  return (
    <article className="sp-card">
      <div className="sp-img-container">
        <img
          src={product.image}
          alt={product.name}
          className="sp-img"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80';
          }}
        />
        <div className="sp-badges-overlay">
          <span className="sp-category-pill">{product.category}</span>
          <span className={`sp-stock-pill ${isOut ? 'out' : isLow ? 'low' : 'ok'}`}>
            <span className="sp-stock-dot" />
            {isOut ? 'Out of Stock' : isLow ? `Only ${stockNum} left` : 'In Stock'}
          </span>
        </div>
      </div>

      <div className="sp-body">
        <h3 className="sp-title">{product.name}</h3>

        <div className="sp-footer">
          <div className="sp-price-box">
            <span className="sp-price-sub">Price</span>
            <strong className="sp-price-val">{formatDA(product.price)}</strong>
          </div>

          <button
            type="button"
            className={`sp-add-btn ${added ? 'added' : ''}`}
            onClick={handleAdd}
            disabled={isOut}
          >
            {isOut ? (
              <>
                <AlertCircle size={15} />
                <span>Sold Out</span>
              </>
            ) : added ? (
              <>
                <Check size={15} />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag size={15} />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
