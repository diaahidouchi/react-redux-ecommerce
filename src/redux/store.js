import { configureStore } from '@reduxjs/toolkit';
import adminReducer from './adminSlice';
import cartReducer from './cartSlice';
import productsReducer from './productsSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,
    products: productsReducer,
    admin: adminReducer,
  },
});

export default store;
