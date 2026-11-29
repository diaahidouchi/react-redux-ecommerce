import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  Edit3,
  ExternalLink,
  Filter,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  clearAdminError,
  deleteAdminOrder,
  fetchAdminOrders,
  fetchAdminStats,
  updateOrderStatus,
} from '../redux/adminSlice';
import { fetchCart, fetchOrders } from '../redux/cartSlice';
import {
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
} from '../redux/productsSlice';

const ORDER_STATUS_CONFIG = {
  pending: { label: 'Pending', bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  confirmed: { label: 'Confirmed', bg: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' },
  processing: { label: 'Processing', bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  shipped: { label: 'Shipped', bg: '#f5f3ff', color: '#6d28d9', dot: '#8b5cf6' },
  delivered: { label: 'Delivered', bg: '#ecfdf5', color: '#047857', dot: '#10b981' },
  cancelled: { label: 'Cancelled', bg: '#fef2f2', color: '#b91c1c', dot: '#ef4444' },
};

const SUGGESTED_CATEGORIES = ['Audio', 'Accessories', 'Wearables', 'Components', 'Gaming', 'Office'];

const EMPTY_PRODUCT_FORM = {
  name: '',
  category: '',
  price: '',
  stock: '',
  image: '',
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

export default function AdminDashboard({ onBackToStore }) {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.items);
  const { orders, stats, error: adminError } = useSelector(
    (state) => state.admin
  );

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [savingProduct, setSavingProduct] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshAllData = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchProducts()).unwrap(),
        dispatch(fetchCategories()).unwrap(),
        dispatch(fetchAdminOrders()).unwrap(),
        dispatch(fetchAdminStats()).unwrap(),
      ]);
      showToast('Dashboard data synchronized');
    } catch {
      showToast('Failed to refresh data from server', 'error');
    } finally {
      setRefreshing(false);
    }
  }, [dispatch, showToast]);

  useEffect(() => {
    dispatch(fetchProducts());
    dispatch(fetchCategories());
    dispatch(fetchAdminOrders());
    dispatch(fetchAdminStats());
  }, [dispatch]);

  const openAddModal = () => {
    setEditingProduct(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setFormErrors({});
    setProductModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock ?? 0),
      image: product.image,
    });
    setFormErrors({});
    setProductModalOpen(true);
  };

  const closeProductModal = () => {
    setProductModalOpen(false);
    setEditingProduct(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setFormErrors({});
  };

  const validateProductForm = () => {
    const errs = {};
    if (!productForm.name.trim()) errs.name = 'Product name is required';
    if (!productForm.category.trim()) errs.category = 'Category is required';

    const p = Number(productForm.price);
    if (!productForm.price || Number.isNaN(p) || p < 0) {
      errs.price = 'Price must be a valid number >= 0';
    }

    const s = Number(productForm.stock);
    if (productForm.stock === '' || !Number.isInteger(s) || s < 0) {
      errs.stock = 'Stock must be an integer >= 0';
    }

    if (!productForm.image.trim()) {
      errs.image = 'Image URL is required';
    } else {
      try {
        new URL(productForm.image.trim());
      } catch {
        errs.image = 'Please enter a valid URL';
      }
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (!validateProductForm()) return;

    setSavingProduct(true);
    const payload = {
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      image: productForm.image.trim(),
    };

    try {
      if (editingProduct) {
        await dispatch(updateProduct({ id: editingProduct.id, ...payload })).unwrap();
        showToast(`Product "${payload.name}" updated successfully`);
      } else {
        await dispatch(createProduct(payload)).unwrap();
        showToast(`Product "${payload.name}" added to catalog`);
      }
      closeProductModal();
      dispatch(fetchCategories());
      dispatch(fetchAdminStats());
      dispatch(fetchCart());
    } catch (err) {
      showToast(typeof err === 'string' ? err : 'Operation failed', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      if (deleteTarget.type === 'product') {
        await dispatch(deleteProduct(deleteTarget.id)).unwrap();
        showToast(`Product "${deleteTarget.name}" deleted`);
        dispatch(fetchCategories());
        dispatch(fetchAdminStats());
        dispatch(fetchCart());
      } else if (deleteTarget.type === 'order') {
        await dispatch(deleteAdminOrder(deleteTarget.id)).unwrap();
        showToast(`Order #${deleteTarget.id} deleted successfully`);
        dispatch(fetchAdminStats());
        dispatch(fetchOrders());
      }
    } catch (err) {
      showToast(typeof err === 'string' ? err : 'Delete failed', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await dispatch(updateOrderStatus({ id: orderId, status: newStatus })).unwrap();
      showToast(`Order #${orderId} marked as ${newStatus}`);
      dispatch(fetchAdminStats());
      dispatch(fetchOrders());
    } catch (err) {
      showToast(typeof err === 'string' ? err : 'Status update failed', 'error');
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(productSearch.toLowerCase()) ||
        String(p.id).includes(productSearch);

      const matchesCat =
        selectedCategoryFilter === 'All' || p.category === selectedCategoryFilter;

      return matchesSearch && matchesCat;
    });
  }, [products, productSearch, selectedCategoryFilter]);

  const uniqueCategories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus =
        orderStatusFilter === 'All' || o.status.toLowerCase() === orderStatusFilter.toLowerCase();

      const searchLower = orderSearch.toLowerCase();
      const matchesSearch =
        !orderSearch ||
        String(o.id).includes(searchLower) ||
        (o.customer_name && o.customer_name.toLowerCase().includes(searchLower)) ||
        (o.customer_email && o.customer_email.toLowerCase().includes(searchLower)) ||
        (o.shipping_address && o.shipping_address.toLowerCase().includes(searchLower));

      return matchesStatus && matchesSearch;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const orderCountsByStatus = useMemo(() => {
    const counts = { All: orders.length };
    for (const key of Object.keys(ORDER_STATUS_CONFIG)) {
      counts[key] = orders.filter((o) => o.status.toLowerCase() === key).length;
    }
    return counts;
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 4), [orders]);

  return (
    <div className="adm-root">
      {sidebarOpen && (
        <div
          className="adm-backdrop md-hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`adm-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="adm-sidebar-brand">
          <div className="adm-brand-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
            <img src="/logo.svg" alt="DiaaStore" style={{ width: 32, height: 32 }} />
          </div>
          <div className="adm-brand-text">
            <span className="adm-brand-title">DiaaStore</span>
            <span className="adm-brand-tag">Admin Console</span>
          </div>
          <button
            type="button"
            className="adm-icon-btn md-hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Admin Navigation">
          <button
            type="button"
            className={`adm-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('overview');
              setSidebarOpen(false);
            }}
          >
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </button>

          <button
            type="button"
            className={`adm-nav-item ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('products');
              setSidebarOpen(false);
            }}
          >
            <Package size={18} />
            <span>Products</span>
            <span className="adm-count-pill">{products.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('orders');
              setSidebarOpen(false);
            }}
          >
            <ShoppingCart size={18} />
            <span>Orders</span>
            <span className="adm-count-pill">{orders.length}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-item ${activeTab === 'database' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('database');
              setSidebarOpen(false);
            }}
          >
            <Database size={18} />
            <span>Database & Storage</span>
          </button>
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-db-status">
            <span className="adm-status-led" />
            <div className="adm-db-info">
              <span className="adm-db-title">Database Storage</span>
              <span className="adm-db-sub">Status: Connected & Healthy</span>
            </div>
          </div>

          <button
            type="button"
            className="adm-store-link"
            onClick={onBackToStore}
            title="Return to customer store"
          >
            <ArrowLeft size={16} />
            <span>Storefront</span>
            <ExternalLink size={13} style={{ marginLeft: 'auto', opacity: 0.6 }} />
          </button>
        </div>
      </aside>

      <div className="adm-main-shell">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-icon-btn md-hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="adm-breadcrumbs">
              <span className="adm-crumb-root">Admin</span>
              <span className="adm-crumb-sep">/</span>
              <span className="adm-crumb-active">
                {activeTab === 'overview'
                  ? 'Overview & Metrics'
                  : activeTab === 'products'
                    ? 'Products Catalog'
                    : activeTab === 'orders'
                      ? 'Orders & Fulfillment'
                      : 'Database Diagnostics'}
              </span>
            </div>
          </div>

          <div className="adm-topbar-right">
            <button
              type="button"
              className={`adm-btn-ghost ${refreshing ? 'spinning' : ''}`}
              onClick={refreshAllData}
              title="Sync store data"
            >
              <RefreshCw size={15} className={refreshing ? 'spin-icon' : ''} />
              <span className="sm-hidden">Sync</span>
            </button>

            <button
              type="button"
              className="adm-btn-primary"
              onClick={openAddModal}
            >
              <Plus size={16} />
              <span>Add Product</span>
            </button>
          </div>
        </header>

        <main className="adm-content-area">
          {adminError && (
            <div className="adm-alert-bar">
              <AlertCircle size={18} />
              <span>{adminError}</span>
              <button
                type="button"
                className="adm-alert-dismiss"
                onClick={() => dispatch(clearAdminError())}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="adm-view-container">
              <div className="adm-metrics-grid">
                <div className="adm-metric-card">
                  <div className="adm-metric-header">
                    <span className="adm-metric-label">Total Revenue</span>
                    <div className="adm-metric-icon emerald">
                      <TrendingUp size={16} />
                    </div>
                  </div>
                  <div className="adm-metric-value">{formatDA(stats.totalRevenue)}</div>
                  <span className="adm-metric-sub">Confirmed & fulfilled orders</span>
                </div>

                <div className="adm-metric-card">
                  <div className="adm-metric-header">
                    <span className="adm-metric-label">Orders Placed</span>
                    <div className="adm-metric-icon indigo">
                      <ShoppingCart size={16} />
                    </div>
                  </div>
                  <div className="adm-metric-value">{stats.totalOrders}</div>
                  <span className="adm-metric-sub">
                    <strong style={{ color: '#4f46e5' }}>{stats.activeOrders} active</strong> in pipeline
                  </span>
                </div>

                <div className="adm-metric-card">
                  <div className="adm-metric-header">
                    <span className="adm-metric-label">Catalog Products</span>
                    <div className="adm-metric-icon sky">
                      <Package size={16} />
                    </div>
                  </div>
                  <div className="adm-metric-value">{stats.totalProducts}</div>
                  <span className="adm-metric-sub">{stats.totalStock} items total inventory</span>
                </div>

                <div className="adm-metric-card">
                  <div className="adm-metric-header">
                    <span className="adm-metric-label">Inventory Health</span>
                    <div className={`adm-metric-icon ${stats.lowStockCount > 0 ? 'amber' : 'emerald'}`}>
                      {stats.lowStockCount > 0 ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                    </div>
                  </div>
                  <div className="adm-metric-value">
                    {stats.lowStockCount > 0 ? `${stats.lowStockCount} Low Stock` : 'Healthy'}
                  </div>
                  <span className="adm-metric-sub">
                    {stats.lowStockCount > 0 ? 'Requires restocking (≤ 5 left)' : 'All products well stocked'}
                  </span>
                </div>
              </div>

              <div className="adm-overview-layout">
                <section className="adm-card">
                  <div className="adm-card-header">
                    <div>
                      <h3 className="adm-card-title">Recent Orders</h3>
                      <p className="adm-card-desc">Latest customer orders and fulfillment status</p>
                    </div>
                    <button
                      type="button"
                      className="adm-link-btn"
                      onClick={() => setActiveTab('orders')}
                    >
                      View all orders ({orders.length}) →
                    </button>
                  </div>

                  {recentOrders.length === 0 ? (
                    <div className="adm-empty-state-compact">
                      <ShoppingCart size={32} />
                      <p>No customer orders placed yet</p>
                      <span>Checkout through the store to test orders</span>
                    </div>
                  ) : (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((order) => {
                            const cfg = ORDER_STATUS_CONFIG[order.status.toLowerCase()] || ORDER_STATUS_CONFIG.pending;
                            return (
                              <tr key={order.id}>
                                <td>
                                  <span className="adm-id-badge">#{order.id}</span>
                                </td>
                                <td>
                                  <div className="adm-customer-cell">
                                    <strong>{order.customer_name}</strong>
                                    <span className="adm-cell-sub">{order.customer_email || 'No email'}</span>
                                  </div>
                                </td>
                                <td>
                                  <span className="adm-items-count">
                                    {order.items?.length || 0} item{order.items?.length === 1 ? '' : 's'}
                                  </span>
                                </td>
                                <td>
                                  <strong>{formatDA(order.total_amount)}</strong>
                                </td>
                                <td>
                                  <span
                                    className="adm-status-badge"
                                    style={{ backgroundColor: cfg.bg, color: cfg.color }}
                                  >
                                    <span className="adm-status-dot" style={{ backgroundColor: cfg.dot }} />
                                    {cfg.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="adm-card">
                  <div className="adm-card-header">
                    <div>
                      <h3 className="adm-card-title">Quick Actions & Catalog</h3>
                      <p className="adm-card-desc">Control your e-commerce repository</p>
                    </div>
                  </div>

                  <div className="adm-quick-actions">
                    <button
                      type="button"
                      className="adm-quick-tile"
                      onClick={openAddModal}
                    >
                      <div className="adm-tile-icon indigo">
                        <Plus size={20} />
                      </div>
                      <div className="adm-tile-content">
                        <strong>New Product</strong>
                        <span>Add new item to catalog</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="adm-quick-tile"
                      onClick={() => setActiveTab('products')}
                    >
                      <div className="adm-tile-icon sky">
                        <Package size={20} />
                      </div>
                      <div className="adm-tile-content">
                        <strong>Manage Products ({products.length})</strong>
                        <span>Edit prices, inventory, and categories</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="adm-quick-tile"
                      onClick={() => setActiveTab('orders')}
                    >
                      <div className="adm-tile-icon emerald">
                        <ShoppingCart size={20} />
                      </div>
                      <div className="adm-tile-content">
                        <strong>Process Orders ({orders.length})</strong>
                        <span>Update fulfillment and shipping states</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="adm-quick-tile"
                      onClick={onBackToStore}
                    >
                      <div className="adm-tile-icon violet">
                        <Store size={20} />
                      </div>
                      <div className="adm-tile-content">
                        <strong>Preview Storefront</strong>
                        <span>Test shopping cart & checkout flow</span>
                      </div>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="adm-view-container">
              <div className="adm-filter-bar">
                <div className="adm-search-wrap">
                  <Search size={16} className="adm-search-icon" />
                  <input
                    type="text"
                    className="adm-search-input"
                    placeholder="Search by product name, category, or ID..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                  {productSearch && (
                    <button
                      type="button"
                      className="adm-search-clear"
                      onClick={() => setProductSearch('')}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="adm-filter-group">
                  <div className="adm-select-wrap">
                    <Filter size={14} className="adm-select-icon" />
                    <select
                      className="adm-select"
                      value={selectedCategoryFilter}
                      onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    >
                      {uniqueCategories.map((c) => (
                        <option key={c} value={c}>
                          Category: {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    className="adm-btn-primary"
                    onClick={openAddModal}
                  >
                    <Plus size={16} />
                    <span>New Product</span>
                  </button>
                </div>
              </div>

              <div className="adm-card">
                {filteredProducts.length === 0 ? (
                  <div className="adm-empty-state">
                    <div className="adm-empty-icon">
                      <Package size={36} />
                    </div>
                    <h3>No products found</h3>
                    <p>
                      {products.length === 0
                        ? 'Your catalog is empty. Create your first product to begin selling.'
                        : 'No products matched your search or category filter.'}
                    </p>
                    <button
                      type="button"
                      className="adm-btn-primary"
                      onClick={openAddModal}
                      style={{ marginTop: '16px' }}
                    >
                      <Plus size={16} />
                      <span>Add Product Now</span>
                    </button>
                  </div>
                ) : (
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Inventory</th>
                          <th>Added</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((product) => {
                          const stockNum = product.stock ?? 0;
                          const isOut = stockNum <= 0;
                          const isLow = stockNum > 0 && stockNum <= 5;
                          return (
                            <tr key={product.id}>
                              <td>
                                <div className="adm-product-cell">
                                  <div className="adm-thumb-wrap">
                                    <img
                                      src={product.image}
                                      alt={product.name}
                                      className="adm-product-thumb"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        e.currentTarget.nextSibling.style.display = 'flex';
                                      }}
                                    />
                                    <div className="adm-thumb-fallback" style={{ display: 'none' }}>
                                      <Boxes size={18} />
                                    </div>
                                  </div>
                                  <div className="adm-product-meta">
                                    <strong className="adm-product-title">{product.name}</strong>
                                    <span className="adm-cell-sub">ID: #{product.id}</span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="adm-category-badge">{product.category}</span>
                              </td>
                              <td>
                                <strong className="adm-price-text">{formatDA(product.price)}</strong>
                              </td>
                              <td>
                                <span
                                  className={`adm-stock-badge ${isOut ? 'out' : isLow ? 'low' : 'ok'}`}
                                >
                                  <span className="adm-stock-dot" />
                                  {isOut ? 'Out of Stock' : `${stockNum} units`}
                                </span>
                              </td>
                              <td>
                                <span className="adm-cell-sub">{formatDate(product.created_at)}</span>
                              </td>
                              <td>
                                <div className="adm-row-actions">
                                  <button
                                    type="button"
                                    className="adm-action-btn edit"
                                    onClick={() => openEditModal(product)}
                                    title="Edit product"
                                  >
                                    <Edit3 size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="adm-action-btn delete"
                                    onClick={() =>
                                      setDeleteTarget({
                                        type: 'product',
                                        id: product.id,
                                        name: product.name,
                                      })
                                    }
                                    title="Delete product"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="adm-view-container">
              <div className="adm-filter-bar">
                <div className="adm-search-wrap">
                  <Search size={16} className="adm-search-icon" />
                  <input
                    type="text"
                    className="adm-search-input"
                    placeholder="Search by customer name, email, or order #..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                  {orderSearch && (
                    <button
                      type="button"
                      className="adm-search-clear"
                      onClick={() => setOrderSearch('')}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="adm-status-tabs">
                  <button
                    type="button"
                    className={`adm-status-tab ${orderStatusFilter === 'All' ? 'active' : ''}`}
                    onClick={() => setOrderStatusFilter('All')}
                  >
                    All ({orderCountsByStatus.All})
                  </button>
                  {Object.entries(ORDER_STATUS_CONFIG).map(([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      className={`adm-status-tab ${orderStatusFilter.toLowerCase() === key ? 'active' : ''}`}
                      onClick={() => setOrderStatusFilter(key)}
                    >
                      {cfg.label} ({orderCountsByStatus[key] || 0})
                    </button>
                  ))}
                </div>
              </div>

              <div className="adm-card">
                {filteredOrders.length === 0 ? (
                  <div className="adm-empty-state">
                    <div className="adm-empty-icon">
                      <ShoppingCart size={36} />
                    </div>
                    <h3>No orders found</h3>
                    <p>
                      {orders.length === 0
                        ? 'No purchases have been placed yet. Orders created via the Storefront or POST /api/orders will appear here.'
                        : 'No orders match your selected status or search term.'}
                    </p>
                  </div>
                ) : (
                  <div className="adm-orders-grid">
                    {filteredOrders.map((order) => {
                      const cfg = ORDER_STATUS_CONFIG[order.status.toLowerCase()] || ORDER_STATUS_CONFIG.pending;
                      const initials = (order.customer_name || 'G')
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <div key={order.id} className="adm-order-card">
                          <div className="adm-order-card-top">
                            <div className="adm-order-id-group">
                              <span className="adm-id-badge large">#{order.id}</span>
                              <div className="adm-order-date-row">
                                <Clock size={13} style={{ opacity: 0.6 }} />
                                <span>{formatDate(order.created_at)}</span>
                              </div>
                            </div>

                            <div className="adm-order-actions-top">
                              <div className="adm-status-selector-wrap">
                                <span className="adm-status-dot" style={{ backgroundColor: cfg.dot }} />
                                <select
                                  className="adm-status-select"
                                  value={order.status.toLowerCase()}
                                  onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                                  style={{ color: cfg.color }}
                                >
                                  {Object.entries(ORDER_STATUS_CONFIG).map(([val, conf]) => (
                                    <option key={val} value={val}>
                                      {conf.label}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown size={14} className="adm-select-arrow" />
                              </div>

                              <button
                                type="button"
                                className="adm-action-btn delete"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'order',
                                    id: order.id,
                                    name: `Order #${order.id}`,
                                  })
                                }
                                title="Delete order"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="adm-order-customer-box">
                            <div className="adm-avatar">{initials}</div>
                            <div className="adm-customer-details">
                              <strong className="adm-customer-name">{order.customer_name}</strong>
                              <span className="adm-customer-email">{order.customer_email || 'No email provided'}</span>
                              {order.shipping_address && (
                                <span className="adm-customer-address">{order.shipping_address}</span>
                              )}
                            </div>
                          </div>

                          <div className="adm-order-items-box">
                            <span className="adm-items-label">Ordered Items ({order.items?.length || 0})</span>
                            <div className="adm-order-items-list">
                              {order.items?.map((item) => (
                                <div key={item.id} className="adm-order-item-row">
                                  <div className="adm-item-info">
                                    <span className="adm-item-qty">{item.quantity}×</span>
                                    <span className="adm-item-name">{item.name}</span>
                                    {item.category && <span className="adm-item-cat">{item.category}</span>}
                                  </div>
                                  <span className="adm-item-subtotal">
                                    {formatDA(item.price * item.quantity)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="adm-order-total-bar">
                            <span className="adm-total-label">Total Amount Paid</span>
                            <strong className="adm-total-val">{formatDA(order.total_amount)}</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'database' && (
            <div className="adm-view-container">
              <div className="adm-card">
                <div className="adm-card-header">
                  <div>
                    <h3 className="adm-card-title">Storage & Catalog Diagnostics</h3>
                    <p className="adm-card-desc">Persistent database state & catalog metrics</p>
                  </div>
                  <button
                    type="button"
                    className="adm-btn-ghost"
                    onClick={refreshAllData}
                  >
                    <RefreshCw size={15} />
                    <span>Check Connection</span>
                  </button>
                </div>

                <div className="adm-db-grid">
                  <div className="adm-db-tile">
                    <span className="adm-db-tile-label">Storage Engine</span>
                    <strong>Production Embedded Store</strong>
                    <span className="adm-cell-sub">Synchronous high-performance engine with WAL</span>
                  </div>

                  <div className="adm-db-tile">
                    <span className="adm-db-tile-label">Storage Target</span>
                    <strong style={{ fontFamily: 'monospace', fontSize: '13px' }}>
                      backend/data/ecommerce.db
                    </strong>
                    <span className="adm-cell-sub">Local persistent storage</span>
                  </div>

                  <div className="adm-db-tile">
                    <span className="adm-db-tile-label">Products in Catalog</span>
                    <strong>{products.length} items</strong>
                    <span className="adm-cell-sub">Active catalog inventory</span>
                  </div>

                  <div className="adm-db-tile">
                    <span className="adm-db-tile-label">Customer Orders</span>
                    <strong>{orders.length} orders</strong>
                    <span className="adm-cell-sub">Verified customer orders and receipts</span>
                  </div>
                </div>

                <div className="adm-db-callout">
                  <Database size={20} />
                  <div>
                    <strong>Direct Persistent Catalog</strong>
                    <p>
                      Every product created, inventory change made, and order status updated through this
                      console persists immediately to disk and can be modified or removed at any time.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {productModalOpen && (
        <div className="adm-modal-overlay">
          <div className="adm-modal-box">
            <div className="adm-modal-header">
              <div>
                <h3 className="adm-modal-title">
                  {editingProduct ? `Edit Product #${editingProduct.id}` : 'Create New Product'}
                </h3>
                <p className="adm-modal-desc">
                  {editingProduct
                    ? 'Update pricing, category, or inventory levels'
                    : 'Fill in details below to publish a product to your catalog'}
                </p>
              </div>
              <button
                type="button"
                className="adm-icon-btn"
                onClick={closeProductModal}
                disabled={savingProduct}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="adm-modal-form">
              <div className="adm-form-row">
                <div className="adm-field">
                  <label htmlFor="p-name" className="adm-label">
                    Product Title <span className="req">*</span>
                  </label>
                  <input
                    id="p-name"
                    type="text"
                    className={`adm-input ${formErrors.name ? 'invalid' : ''}`}
                    placeholder="e.g. Wireless ANC Headphones"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  />
                  {formErrors.name && <span className="adm-field-err">{formErrors.name}</span>}
                </div>

                <div className="adm-field">
                  <label htmlFor="p-cat" className="adm-label">
                    Category <span className="req">*</span>
                  </label>
                  <input
                    id="p-cat"
                    type="text"
                    className={`adm-input ${formErrors.category ? 'invalid' : ''}`}
                    placeholder="e.g. Audio, Accessories..."
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  />
                  {formErrors.category && <span className="adm-field-err">{formErrors.category}</span>}
                  <div className="adm-chips-row">
                    {SUGGESTED_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className="adm-chip"
                        onClick={() => setProductForm({ ...productForm, category: cat })}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="adm-form-row">
                <div className="adm-field">
                  <label htmlFor="p-price" className="adm-label">
                    Price (DA) <span className="req">*</span>
                  </label>
                  <div className="adm-input-prefix-wrap">
                    <span className="adm-input-prefix">DA</span>
                    <input
                      id="p-price"
                      type="number"
                      step="0.01"
                      min="0"
                      className={`adm-input with-prefix ${formErrors.price ? 'invalid' : ''}`}
                      placeholder="0.00"
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    />
                  </div>
                  {formErrors.price && <span className="adm-field-err">{formErrors.price}</span>}
                </div>

                <div className="adm-field">
                  <label htmlFor="p-stock" className="adm-label">
                    Stock Quantity <span className="req">*</span>
                  </label>
                  <input
                    id="p-stock"
                    type="number"
                    step="1"
                    min="0"
                    className={`adm-input ${formErrors.stock ? 'invalid' : ''}`}
                    placeholder="e.g. 50"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  />
                  {formErrors.stock && <span className="adm-field-err">{formErrors.stock}</span>}
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="p-img" className="adm-label">
                  Image URL <span className="req">*</span>
                </label>
                <input
                  id="p-img"
                  type="url"
                  className={`adm-input ${formErrors.image ? 'invalid' : ''}`}
                  placeholder="https://images.unsplash.com/..."
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                />
                {formErrors.image && <span className="adm-field-err">{formErrors.image}</span>}

                {productForm.image && (
                  <div className="adm-img-preview-box">
                    <span className="adm-cell-sub">Image Preview:</span>
                    <img
                      src={productForm.image}
                      alt="Preview"
                      className="adm-img-preview"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-ghost"
                  onClick={closeProductModal}
                  disabled={savingProduct}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={savingProduct}
                >
                  {savingProduct ? 'Saving changes...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="adm-modal-overlay">
          <div className="adm-confirm-dialog">
            <div className="adm-confirm-icon">
              <AlertTriangle size={24} />
            </div>
            <div className="adm-confirm-body">
              <h3 className="adm-confirm-title">Confirm Deletion</h3>
              <p className="adm-confirm-desc">
                Are you sure you want to permanently delete{' '}
                <strong>{deleteTarget.name}</strong>? This action cannot be reversed.
              </p>
            </div>
            <div className="adm-confirm-actions">
              <button
                type="button"
                className="adm-btn-ghost"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn-danger"
                onClick={confirmDelete}
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`adm-toast ${toast.type}`}>
          {toast.type === 'error' ? (
            <AlertCircle size={18} className="toast-icon error" />
          ) : (
            <CheckCircle2 size={18} className="toast-icon success" />
          )}
          <span className="toast-msg">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
