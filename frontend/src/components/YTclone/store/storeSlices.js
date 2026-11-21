// NOTE: Deprecated duplicate. The active slice is Features/Auth/storeSlices.js.
// setUsername/clearUsername were invalid exports and have been removed.
import { createSlice } from "@reduxjs/toolkit";

const appSlice = createSlice({
  name: "app",
  initialState: {
    video: [],
    category: "coding for beginners",
  },
  reducers: {
    setHomeVideos: (state, action) => {
      state.video = action.payload;
    },
    setcategory: (state, action) => {
      state.category = action.payload;
    },
  },
});

export const { setHomeVideos, setcategory } = appSlice.actions;
export default appSlice.reducer;
