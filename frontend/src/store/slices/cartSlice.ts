import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Cart, CartItem } from '../../types';
import { cartApi } from '../../services/api';

interface CartState {
  cart: Cart | null;
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  cart: null,
  loading: false,
  error: null,
};

// 비동기 액션들
export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await cartApi.getCart();
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '장바구니를 가져올 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '장바구니 조회 중 오류가 발생했습니다.'
      );
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (data: { productId: string; quantity: number }, { rejectWithValue }) => {
    try {
      const response = await cartApi.addToCart(data);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '장바구니에 추가할 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '장바구니 추가 중 오류가 발생했습니다.'
      );
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async (data: { itemId: string; quantity: number }, { rejectWithValue }) => {
    try {
      const response = await cartApi.updateCartItem(data.itemId, data.quantity);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '장바구니 수량을 변경할 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '장바구니 수량 변경 중 오류가 발생했습니다.'
      );
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (itemId: string, { rejectWithValue }) => {
    try {
      const response = await cartApi.removeFromCart(itemId);
      
      if (response.data.success) {
        return itemId;
      } else {
        return rejectWithValue(response.data.message || '장바구니에서 삭제할 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '장바구니 삭제 중 오류가 발생했습니다.'
      );
    }
  }
);

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await cartApi.clearCart();
      
      if (response.data.success) {
        return true;
      } else {
        return rejectWithValue(response.data.message || '장바구니를 비울 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '장바구니 비우기 중 오류가 발생했습니다.'
      );
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    // 로컬 상태에서 즉시 수량 변경 (낙관적 업데이트)
    updateItemQuantityLocally: (state, action: PayloadAction<{ itemId: string; quantity: number }>) => {
      if (state.cart) {
        const item = state.cart.items.find(item => item.id === action.payload.itemId);
        if (item) {
          item.quantity = action.payload.quantity;
          item.totalPrice = item.unitPrice * action.payload.quantity;
          
          // 총합 재계산
          state.cart.totalAmount = state.cart.items.reduce(
            (total, item) => total + item.totalPrice, 0
          );
        }
      }
    },
  },
  extraReducers: (builder) => {
    // 장바구니 조회
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
        state.error = null;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // 장바구니에 추가
    builder
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
        state.error = null;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // 장바구니 아이템 수량 변경
    builder
      .addCase(updateCartItem.pending, (state) => {
        state.error = null;
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        state.cart = action.payload;
        state.error = null;
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        state.error = action.payload as string;
        // 에러 발생 시 다시 장바구니 조회하여 상태 복구
      });

    // 장바구니에서 제거
    builder
      .addCase(removeFromCart.pending, (state) => {
        state.error = null;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        if (state.cart) {
          state.cart.items = state.cart.items.filter(item => item.id !== action.payload);
          state.cart.totalAmount = state.cart.items.reduce(
            (total, item) => total + item.totalPrice, 0
          );
        }
        state.error = null;
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.error = action.payload as string;
      });

    // 장바구니 비우기
    builder
      .addCase(clearCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearCart.fulfilled, (state) => {
        state.loading = false;
        state.cart = {
          id: state.cart?.id || '',
          userId: state.cart?.userId || '',
          items: [],
          totalAmount: 0,
          updatedAt: new Date().toISOString(),
        };
        state.error = null;
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, updateItemQuantityLocally } = cartSlice.actions;
export default cartSlice.reducer;
