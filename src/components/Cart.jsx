import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  clearCart
} from '../redux/cartSlice';

export default function Cart({ onContinueShopping }) {
  const dispatch = useDispatch();
  const cartItems = useSelector((state) => state.cart.cartItems);

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (cartItems.length === 0) {
    return (
      <div className="cart-empty">
        <h2>Your Cart is Empty</h2>
        <p>You have not added any products yet.</p>
        <button className="btn-secondary" onClick={onContinueShopping}>
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h2>Shopping Cart</h2>
        <button
          className="btn-clear"
          onClick={() => dispatch(clearCart())}
        >
          Clear Cart
        </button>
      </div>

      <table className="cart-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Price</th>
            <th>Quantity</th>
            <th>Subtotal</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {cartItems.map((item) => (
            <tr key={item.id}>
              <td className="cart-item-info">
                <img src={item.image} alt={item.name} className="cart-thumb" />
                <div>
                  <strong>{item.name}</strong>
                  <span className="cart-cat">{item.category}</span>
                </div>
              </td>
              <td>DA{item.price.toFixed(2)}</td>
              <td>
                <div className="qty-controls">
                  <button
                    className="qty-btn"
                    onClick={() => dispatch(decreaseQuantity(item.id))}
                  >
                    -
                  </button>
                  <span className="qty-number">{item.quantity}</span>
                  <button
                    className="qty-btn"
                    onClick={() => dispatch(increaseQuantity(item.id))}
                  >
                    +
                  </button>
                </div>
              </td>
              <td>${(item.price * item.quantity).toFixed(2)}</td>
              <td>
                <button
                  className="btn-remove"
                  onClick={() => dispatch(removeFromCart(item.id))}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart-summary">
        <div className="total-box">
          <span>Total:</span>
          <strong>DA{totalAmount.toFixed(2)}</strong>
        </div>
        <div className="cart-actions">
          <button className="btn-secondary" onClick={onContinueShopping}>
            Continue Shopping
          </button>
          <button
            className="btn-checkout"
            onClick={() => alert('Order submitted! Thank you.')}
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
