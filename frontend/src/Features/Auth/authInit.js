import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import { checkAuth, setFirebaseUser, toUserProfile } from "./AuthSlice";

/**
 * Watch Firebase auth before first render and keep the Redux user in sync.
 * The listener stays mounted so token refresh and remote sign-out propagate.
 */
export const initializeAuth = (dispatch) =>
  new Promise((resolve) => {
    let settled = false;

    onAuthStateChanged(auth, async (firebaseUser) => {
      dispatch(setFirebaseUser(firebaseUser ? toUserProfile(firebaseUser) : null));

      if (firebaseUser) {
        try {
          await dispatch(checkAuth()).unwrap();
        } catch {
          // Profile fetch is optional; Firebase auth already succeeded.
        }
      }

      if (!settled) {
        settled = true;
        resolve(Boolean(firebaseUser));
      }
    });
  });

export const getAuthStatus = async (dispatch) => {
  const authenticated = await initializeAuth(dispatch);
  return { authenticated, user: null };
};

export default { initializeAuth, getAuthStatus };
