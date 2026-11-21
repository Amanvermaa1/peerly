// NOTE: Deprecated. The active store for YTclone features is configured in
// Features/Auth (store slices are in Features/Auth/storeSlices.js).
import { configureStore } from "@reduxjs/toolkit";
import appReducer from "./storeSlices.js";

export const store = configureStore({
  reducer: {
    app: appReducer,
  },
});
