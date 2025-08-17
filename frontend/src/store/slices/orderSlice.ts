import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Order, OrderFilters, OrderForm } from '../../types';
import { orderApi } from '../../services/api';

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  loading: boolean;
  error: string | null;
  filters: OrderFilters;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: OrderState = {
  orders: [],
  currentOrder: null,
  loading: false,
  error: null,
  filters: {
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  },
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
};

// 비동기 액션들
export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (filters: OrderFilters = {}, { rejectWithValue }) => {
    try {
      const response = await orderApi.getOrders(filters);
      
      if (response.data.success) {
        return response.data;
      } else {
        return rejectWithValue(response.data.message || '주문 목록을 가져올 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '주문 목록 조회 중 오류가 발생했습니다.'
      );
    }
  }
);

export const fetchOrder = createAsyncThunk(
  'orders/fetchOrder',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await orderApi.getOrder(id);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '주문 정보를 가져올 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '주문 정보 조회 중 오류가 발생했습니다.'
      );
    }
  }
);

export const createOrder = createAsyncThunk(
  'orders/createOrder',
  async (orderData: OrderForm, { rejectWithValue }) => {
    try {
      const response = await orderApi.createOrder(orderData);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '주문을 생성할 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '주문 생성 중 오류가 발생했습니다.'
      );
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  'orders/updateOrderStatus',
  async (data: { id: string; status: string; notes?: string; trackingNumber?: string }, { rejectWithValue }) => {
    try {
      const { id, ...updateData } = data;
      const response = await orderApi.updateOrderStatus(id, updateData.status, updateData);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        return rejectWithValue(response.data.message || '주문 상태를 변경할 수 없습니다.');
      }
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || '주문 상태 변경 중 오류가 발생했습니다.'
      );
    }
  }
);

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action: PayloadAction<Partial<OrderFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
    },
    resetOrders: (state) => {
      state.orders = [];
      state.pagination = initialState.pagination;
    },
    // 주문 상태를 로컬에서 즉시 업데이트 (낙관적 업데이트)
    updateOrderStatusLocally: (state, action: PayloadAction<{ id: string; status: string }>) => {
      const order = state.orders.find(order => order.id === action.payload.id);
      if (order) {
        order.status = action.payload.status as any;
        order.updatedAt = new Date().toISOString();
      }
      
      if (state.currentOrder && state.currentOrder.id === action.payload.id) {
        state.currentOrder.status = action.payload.status as any;
        state.currentOrder.updatedAt = new Date().toISOString();
      }
    },
  },
  extraReducers: (builder) => {
    // 주문 목록 조회
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload.data;
        state.pagination = action.payload.pagination || initialState.pagination;
        state.error = null;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // 주문 상세 조회
    builder
      .addCase(fetchOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload;
        state.error = null;
      })
      .addCase(fetchOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // 주문 생성
    builder
      .addCase(createOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload;
        // 주문 목록에도 추가
        state.orders.unshift(action.payload);
        state.error = null;
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // 주문 상태 업데이트
    builder
      .addCase(updateOrderStatus.pending, (state) => {
        state.error = null;
      })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const updatedOrder = action.payload;
        
        // 주문 목록에서 해당 주문 업데이트
        const orderIndex = state.orders.findIndex(order => order.id === updatedOrder.id);
        if (orderIndex !== -1) {
          state.orders[orderIndex] = updatedOrder;
        }
        
        // 현재 주문 정보도 업데이트
        if (state.currentOrder && state.currentOrder.id === updatedOrder.id) {
          state.currentOrder = updatedOrder;
        }
        
        state.error = null;
      })
      .addCase(updateOrderStatus.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { 
  clearError, 
  setFilters, 
  clearCurrentOrder, 
  resetOrders, 
  updateOrderStatusLocally 
} = orderSlice.actions;
export default orderSlice.reducer;
