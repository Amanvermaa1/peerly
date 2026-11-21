import { createSlice, createAsyncThunk, current } from "@reduxjs/toolkit";
import axios from "axios";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth } from "../../firebase/firebase";

const API_BASE =
  (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

// Attach a fresh Firebase ID token only to our own API. Other libraries
// (YouTube, Codolio, Google APIs) use the global axios instance too.
axios.interceptors.request.use(async (config) => {
  const url = config.url || "";
  const isOurApi =
    url.startsWith(API_BASE) || url.startsWith("/api/") || url === "/api";

  if (isOurApi) {
    const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;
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

export const toUserProfile = (firebaseUser) => ({
  id: firebaseUser.uid,
  _id: firebaseUser.uid,
  uid: firebaseUser.uid,
  email: firebaseUser.email,
  name:
    firebaseUser.displayName ||
    firebaseUser.email?.split("@")[0] ||
    "Student",
  photoURL: firebaseUser.photoURL || "",
  profilePic: { url: firebaseUser.photoURL || "" },
});

function authErrorMessage(error) {
  const messages = {
    "auth/invalid-credential": "Invalid email or password",
    "auth/user-not-found": "Invalid email or password",
    "auth/wrong-password": "Invalid email or password",
    "auth/email-already-in-use": "An account already exists for this email",
    "auth/weak-password": "Password must be at least 6 characters",
    "auth/invalid-email": "Enter a valid email address",
    "auth/network-request-failed": "Network error. Please try again.",
  };
  return messages[error?.code] || error?.message || "Authentication failed";
}

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      return { user: toUserProfile(user) };
    } catch (error) {
      return rejectWithValue(authErrorMessage(error));
    }
  }
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async ({ name, email, password }, { rejectWithValue }) => {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      if (name) {
        await updateProfile(user, { displayName: String(name).trim() });
        await user.getIdToken(true);
      }
      return { user: toUserProfile(auth.currentUser || user) };
    } catch (error) {
      return rejectWithValue(authErrorMessage(error));
    }
  }
);

export const editUser = createAsyncThunk(
  "auth/editUser",
  async (updatedData, { rejectWithValue }) => {
    try {
      const response = await axios.put(`${API_BASE}/api/user/edit`, updatedData);
      if (updatedData.name && auth.currentUser) {
        try {
          await updateProfile(auth.currentUser, {
            displayName: String(updatedData.name).trim(),
          });
        } catch {
          // Mongo profile is already saved; Firebase name is cosmetic.
        }
      }
      return response.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Update failed");
    }
  }
);

export const checkAuth = createAsyncThunk(
  "auth/checkAuth",
  async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.user) return rejectWithValue("Not authenticated");
    try {
      const response = await axios.get(`${API_BASE}/api/user`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Not authenticated");
    }
  }
);

const initialState = {
  user: persisted?.user || null,
  loading: false,
  authLoading: true,
  error: null,
  isAuthenticated: Boolean(persisted?.user),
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

const clearUser = (state) => {
  state.user = null;
  state.isAuthenticated = false;
  state.error = null;
  localStorage.removeItem("persisted-auth");
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearUser,
    setFirebaseUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.authLoading = false;
      state.error = null;
      persistAuthState(state);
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
        state.authLoading = false;
        persistAuthState(state);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.authLoading = false;
      })
      .addCase(signupUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.authLoading = false;
        persistAuthState(state);
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.authLoading = false;
      })
      .addCase(editUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editUser.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.user = {
            ...action.payload,
            id: state.user?.id || action.payload._id,
            uid: state.user?.uid,
            _id: state.user?._id || action.payload._id,
          };
        }
        persistAuthState(state);
      })
      .addCase(editUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        if (action.payload && state.user) {
          state.user = {
            ...state.user,
            ...action.payload,
            id: state.user.id,
            uid: state.user.uid,
            _id: state.user._id || action.payload._id,
          };
          persistAuthState(state);
        }
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const logoutUser = createAsyncThunk("auth/logoutUser", async (_, { dispatch }) => {
  await signOut(auth);
  dispatch(clearUser());
});

export const { setFirebaseUser } = authSlice.actions;
export default authSlice.reducer;
