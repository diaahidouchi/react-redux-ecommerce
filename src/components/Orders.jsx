import React from 'react';
import { useSelector } from 'react-redux';
import { ArrowLeft, Clock, PackageCheck } from 'lucide-react';

const ORDER_STATUS_CONFIG = {
  pending: { label: 'Pending', bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  confirmed: { label: 'Confirmed', bg: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' },
  processing: { label: 'Processing', bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  shipped: { label: 'Shipped', bg: '#f5f3ff', color: '#6d28d9', dot: '#8b5cf6' },
  delivered: { label: 'Delivered', bg: '#ecfdf5', color: '#047857', dot: '#10b981' },
  cancelled: { label: 'Cancelled', bg: '#fef2f2', color: '#b91c1c', dot: '#ef4444' },
};

function formatDA(value) {
  const num = Number(value) || 0;
  return `DA ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString.endsWith('Z') ? isoString : `${isoString}Z`);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export default function Orders({ onContinueShopping }) {
  const orders = useSelector((state) => state.cart.orders);

  if (orders.length === 0) {
    return (
      <div className="store-empty-box">
        <div className="store-empty-icon">
          <PackageCheck size={36} />
        </div>
        <h3>No Past Orders</h3>
        <p>Once you place an order, its real-time status, invoice breakdown, and tracking details will appear here.</p>
        <button
          type="button"
          className="store-btn-primary"
          onClick={onContinueShopping}
          style={{ marginTop: '16px' }}
        >
          <ArrowLeft size={16} />
          <span>Browse Products</span>
        </button>
      </div>
    );
  }

  return (
    <div className="store-orders-page">
      <div className="store-orders-header">
        <div>
          <h2 className="store-orders-title">Order History</h2>
          <p className="store-orders-sub">Track and manage your verified purchases and receipts</p>
        </div>
        <button
          type="button"
          className="store-btn-secondary"
          onClick={onContinueShopping}
        >
          <ArrowLeft size={16} />
          <span>Continue Shopping</span>
        </button>
      </div>

      <div className="store-orders-list">
        {orders.map((order) => {
          const cfg = ORDER_STATUS_CONFIG[order.status.toLowerCase()] || ORDER_STATUS_CONFIG.pending;
          return (
            <div key={order.id} className="store-order-card">
              <div className="store-order-card-header">
                <div className="store-order-id-group">
                  <span className="store-order-badge">Order #{order.id}</span>
                  <div className="store-order-date">
                    <Clock size={13} style={{ opacity: 0.6 }} />
                    <span>{formatDate(order.created_at)}</span>
                  </div>
                </div>

                <span
                  className="store-status-pill"
                  style={{ backgroundColor: cfg.bg, color: cfg.color }}
                >
                  <span className="store-status-dot" style={{ backgroundColor: cfg.dot }} />
                  {cfg.label}
                </span>
              </div>

              <div className="store-order-customer-line">
                <span>Customer: <strong>{order.customer_name}</strong></span>
                {order.customer_email && <span> · {order.customer_email}</span>}
                {order.shipping_address && <span> · {order.shipping_address}</span>}
              </div>

              <ul className="store-order-items">
                {order.items?.map((item) => (
                  <li key={item.id} className="store-order-item-row">
                    <div className="store-item-name-group">
                      <span className="store-item-qty">{item.quantity}×</span>
                      <span className="store-item-title">{item.name}</span>
                    </div>
                    <strong>{formatDA(item.price * item.quantity)}</strong>
                  </li>
                ))}
              </ul>

              <div className="store-order-total-bar">
                <span>Total Amount</span>
                <strong className="store-total-price">{formatDA(order.total_amount)}</strong>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
