import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiRequest } from '../api/client';

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest('/cart');
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (product, { rejectWithValue }) => {
    try {
      return await apiRequest('/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (productId, { rejectWithValue }) => {
    try {
      return await apiRequest(`/cart/${productId}`, {
        method: 'DELETE',
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const increaseQuantity = createAsyncThunk(
  'cart/increaseQuantity',
  async (productId, { rejectWithValue }) => {
    try {
      return await apiRequest(`/cart/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'increase' }),
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const decreaseQuantity = createAsyncThunk(
  'cart/decreaseQuantity',
  async (productId, { rejectWithValue }) => {
    try {
      return await apiRequest(`/cart/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'decrease' }),
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest('/cart', {
        method: 'DELETE',
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const checkoutOrder = createAsyncThunk(
  'cart/checkoutOrder',
  async (customerDetails = {}, { rejectWithValue }) => {
    try {
      return await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(customerDetails),
      });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchOrders = createAsyncThunk(
  'cart/fetchOrders',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest('/orders');
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const initialState = {
  cartItems: [],
  totalAmount: 0,
  orders: [],
  lastOrder: null,
  loading: false,
  checkoutLoading: false,
  error: null,
};

const applyCartPayload = (state, action) => {
  state.loading = false;
  state.error = null;
  state.cartItems = action.payload.items;
  state.totalAmount = action.payload.totalAmount;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearLastOrder: (state) => {
      state.lastOrder = null;
    },
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, applyCartPayload)
      .addCase(addToCart.fulfilled, (state, action) => {
        state.lastOrder = null;
        applyCartPayload(state, action);
      })
      .addCase(removeFromCart.fulfilled, applyCartPayload)
      .addCase(increaseQuantity.fulfilled, applyCartPayload)
      .addCase(decreaseQuantity.fulfilled, applyCartPayload)
      .addCase(clearCart.fulfilled, applyCartPayload)
      .addCase(checkoutOrder.pending, (state) => {
        state.checkoutLoading = true;
        state.error = null;
      })
      .addCase(checkoutOrder.fulfilled, (state, action) => {
        state.checkoutLoading = false;
        state.cartItems = [];
        state.totalAmount = 0;
        state.lastOrder = action.payload;
        state.orders = [action.payload, ...state.orders];
      })
      .addCase(checkoutOrder.rejected, (state, action) => {
        state.checkoutLoading = false;
        state.error = action.payload || 'Checkout failed';
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.orders = action.payload;
      })
      .addMatcher(
        (action) =>
          action.type.startsWith('cart/') &&
          action.type.endsWith('/rejected') &&
          action.type !== checkoutOrder.rejected.type,
        (state, action) => {
          state.loading = false;
          state.error = action.payload || 'Cart operation failed';
        }
      );
  },
});

export const { clearLastOrder, clearCartError } = cartSlice.actions;
export default cartSlice.reducer;
