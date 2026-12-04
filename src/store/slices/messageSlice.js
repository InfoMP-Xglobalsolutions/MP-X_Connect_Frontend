import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

export const fetchUnreadMessageCount = createAsyncThunk(
  'messages/fetchUnreadCount',
  async (currentUserId, { rejectWithValue }) => {
    try {
      const { messageService } = await import('../../services/messageService');
      const convs = await messageService.getConversations(currentUserId);
      const unreadChatsCount = (convs || []).filter((c) => (Number(c.unread) || 0) > 0).length;
      return unreadChatsCount;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch unread messages');
    }
  }
);

const messageSlice = createSlice({
  name: 'messages',
  initialState: {
    unreadCount: 0,
    loading: false,
    error: null,
  },
  reducers: {
    setUnreadCount: (state, action) => {
      state.unreadCount = Math.max(0, Number(action.payload || 0));
    },
    decrementUnreadBy: (state, action) => {
      const dec = Number(action.payload || 1);
      state.unreadCount = Math.max(0, state.unreadCount - dec);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUnreadMessageCount.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUnreadMessageCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
        state.loading = false;
        state.error = null;
      })
      .addCase(fetchUnreadMessageCount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setUnreadCount, decrementUnreadBy } = messageSlice.actions;
export default messageSlice.reducer;
