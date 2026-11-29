import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  checkoutOrder,
  clearCart,
  clearCartError,
  clearLastOrder,
  decreaseQuantity,
  increaseQuantity,
  removeFromCart,
} from '../redux/cartSlice';
import { fetchProducts } from '../redux/productsSlice';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatDA(value) {
  const num = Number(value) || 0;
  return `DA ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Cart({ onContinueShopping, onViewOrders }) {
  const dispatch = useDispatch();
  const { cartItems, lastOrder, checkoutLoading, error } = useSelector((state) => state.cart);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [validationError, setValidationError] = useState('');

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handleCheckout = async (e) => {
    e.preventDefault();
    const trimmedEmail = customerEmail.trim();
    if (!trimmedEmail) {
      setValidationError('Customer email is required for order receipt.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setValidationError('Please enter a valid email address (e.g. name@domain.com).');
      return;
    }

    setValidationError('');
    const result = await dispatch(
      checkoutOrder({
        customerName: customerName.trim() || 'Guest Customer',
        customerEmail: trimmedEmail,
        shippingAddress: shippingAddress.trim(),
      })
    );
    if (checkoutOrder.fulfilled.match(result)) {
      setCustomerName('');
      setCustomerEmail('');
      setShippingAddress('');
      dispatch(fetchProducts());
    }
  };

  if (lastOrder && cartItems.length === 0) {
    return (
      <div className="store-confirm-card">
        <div className="store-confirm-icon">
          <CheckCircle2 size={36} />
        </div>
        <span className="store-confirm-pill">Order Confirmed</span>
        <h2>Order #{lastOrder.id} Placed Successfully!</h2>
        <p>
          Receipt sent to <strong>{lastOrder.customer_email}</strong>. Total billed:{' '}
          <strong>{formatDA(lastOrder.total_amount)}</strong>.
        </p>

        <div className="store-confirm-actions">
          <button
            type="button"
            className="store-btn-secondary"
            onClick={() => {
              dispatch(clearLastOrder());
              onContinueShopping();
            }}
          >
            <ArrowLeft size={16} />
            <span>Continue Shopping</span>
          </button>
          <button
            type="button"
            className="store-btn-primary"
            onClick={() => {
              dispatch(clearLastOrder());
              onViewOrders();
            }}
          >
            <span>View in Order History</span>
          </button>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="store-empty-box">
        <div className="store-empty-icon">
          <ShoppingBag size={36} />
        </div>
        <h3>Your Cart is Empty</h3>
        <p>Explore our premium product catalog and add items to your cart.</p>
        <button
          type="button"
          className="store-btn-primary"
          onClick={onContinueShopping}
          style={{ marginTop: '16px' }}
        >
          <ArrowLeft size={16} />
          <span>Browse Catalog</span>
        </button>
      </div>
    );
  }

  const displayedError = validationError || error;

  return (
    <div className="store-cart-layout">
      <div className="store-cart-left">
        <div className="store-cart-header">
          <div>
            <h2 className="store-cart-title">Shopping Cart</h2>
            <p className="store-cart-sub">{cartItems.length} unique item{cartItems.length === 1 ? '' : 's'}</p>
          </div>
          <button
            type="button"
            className="store-btn-danger-ghost"
            onClick={() => dispatch(clearCart())}
          >
            <Trash2 size={14} />
            <span>Clear Cart</span>
          </button>
        </div>

        {displayedError && (
          <div className="store-alert-error">
            <AlertCircle size={16} />
            <span>{displayedError}</span>
            <button
              type="button"
              className="store-alert-close"
              onClick={() => {
                setValidationError('');
                dispatch(clearCartError());
              }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="store-cart-items-table">
          <table className="store-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Subtotal</th>
                <th style={{ textAlign: 'right' }}>Remove</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="store-cart-item-info">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="store-cart-thumb"
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80';
                        }}
                      />
                      <div>
                        <strong className="store-item-name">{item.name}</strong>
                        <span className="store-item-cat">{item.category}</span>
                      </div>
                    </div>
                  </td>
                  <td>{formatDA(item.price)}</td>
                  <td>
                    <div className="store-qty-controls">
                      <button
                        type="button"
                        className="store-qty-btn"
                        onClick={() => dispatch(decreaseQuantity(item.id))}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="store-qty-number">{item.quantity}</span>
                      <button
                        type="button"
                        className="store-qty-btn"
                        onClick={() => dispatch(increaseQuantity(item.id))}
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </td>
                  <td>
                    <strong>{formatDA(item.price * item.quantity)}</strong>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="store-btn-remove"
                      onClick={() => dispatch(removeFromCart(item.id))}
                      title="Remove product"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="store-cart-right">
        <div className="store-summary-card">
          <h3 className="store-summary-title">Order Summary</h3>

          <div className="store-summary-breakdown">
            <div className="store-breakdown-row">
              <span>Subtotal</span>
              <strong>{formatDA(totalAmount)}</strong>
            </div>
            <div className="store-breakdown-row">
              <span>Shipping</span>
              <span className="store-free-shipping">Free</span>
            </div>
            <div className="store-breakdown-total">
              <span>Total</span>
              <strong>{formatDA(totalAmount)}</strong>
            </div>
          </div>

          <form className="store-checkout-form" onSubmit={handleCheckout} noValidate>
            <h4 className="store-form-title">Customer Details</h4>

            <div className="store-field">
              <label htmlFor="c-name" className="store-label">Full Name</label>
              <input
                id="c-name"
                type="text"
                className="store-input"
                placeholder="e.g. John Doe"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="store-field">
              <label htmlFor="c-email" className="store-label">
                Email Address <span className="req">*</span>
              </label>
              <input
                id="c-email"
                type="email"
                className="store-input"
                placeholder="e.g. john@example.com"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  if (validationError) setValidationError('');
                }}
                required
              />
            </div>

            <div className="store-field">
              <label htmlFor="c-address" className="store-label">Shipping Address</label>
              <input
                id="c-address"
                type="text"
                className="store-input"
                placeholder="e.g. Algiers, Algeria"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="store-checkout-btn"
              disabled={checkoutLoading}
            >
              <ShieldCheck size={18} />
              <span>{checkoutLoading ? 'Processing Checkout...' : `Place Order · ${formatDA(totalAmount)}`}</span>
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
