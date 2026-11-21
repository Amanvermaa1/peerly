import { checkAuth } from "./AuthSlice";

/** Verify any persisted token before the first render. */
export const initializeAuth = async (dispatch) => {
  try {
    await dispatch(checkAuth()).unwrap();
    return true;
  } catch {
    // No token or invalid token: ProtectedRoute will send the user to /login.
    return false;
  }
};

export const getAuthStatus = async (dispatch) => {
  const authenticated = await initializeAuth(dispatch);
  return { authenticated, user: null };
};

export default { initializeAuth, getAuthStatus };
