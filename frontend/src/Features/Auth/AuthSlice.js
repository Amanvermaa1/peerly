import { createSlice, createAsyncThunk, current } from "@reduxjs/toolkit";
import axios from "axios";

const API_BASE =
  (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

const getToken = () => localStorage.getItem("token");

const setToken = (token) => {
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
};

// Attach the JWT only to our own API. Other libraries (YouTube, Codolio,
// Google APIs, etc.) use the global axios instance too and must not receive it.
axios.interceptors.request.use((config) => {
  const url = config.url || "";
  const isOurApi =
    url.startsWith(API_BASE) || url.startsWith("/api/") || url === "/api";

  if (isOurApi) {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

const readPersistedState = () => {
  try {
    const stored = localStorage.getItem("persisted-auth");
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    localStorage.removeItem("persisted-auth");
    return null;
  }
};

const persisted = readPersistedState();

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (userdata, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE}/api/user/login`, userdata);
      setToken(response.data.token);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Login failed");
    }
  }
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async (userdata, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE}/api/user/signup`, userdata);
      setToken(response.data.token);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Signup failed");
    }
  }
);

export const editUser = createAsyncThunk(
  "auth/editUser",
  async (updatedData, { rejectWithValue }) => {
    try {
      const response = await axios.put(`${API_BASE}/api/user/edit`, updatedData);
      return response.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Update failed");
    }
  }
);

export const checkAuth = createAsyncThunk(
  "auth/checkAuth",
  async (_, { rejectWithValue }) => {
    if (!getToken()) return rejectWithValue("No authentication token found");
    try {
      const response = await axios.get(`${API_BASE}/api/user`);
      return response.data;
    } catch (error) {
      setToken(null);
      return rejectWithValue(error.response?.data?.error || "Not authenticated");
    }
  }
);

const initialState = {
  user: persisted?.user || null,
  loading: false,
  error: null,
  isAuthenticated: Boolean(persisted?.isAuthenticated && getToken()),
};

export const persistAuthState = (authState) => {
  try {
    const plain = current(authState);
    localStorage.setItem(
      "persisted-auth",
      JSON.stringify({ user: plain.user, isAuthenticated: plain.isAuthenticated })
    );
  } catch (error) {
    console.error("Failed to persist auth state:", error);
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logoutUser: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
      setToken(null);
      localStorage.removeItem("persisted-auth");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        persistAuthState(state);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      .addCase(signupUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        persistAuthState(state);
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      .addCase(editUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editUser.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) state.user = action.payload;
        persistAuthState(state);
      })
      .addCase(editUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(checkAuth.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        persistAuthState(state);
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload;
        localStorage.removeItem("persisted-auth");
      });
  },
});

export const { logoutUser } = authSlice.actions;
export default authSlice.reducer;
