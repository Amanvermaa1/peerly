import { persistStore, persistReducer } from 'redux-persist'
import storage from 'redux-persist/lib/storage'

// Configure which Redux state slices to persist
const persistConfig = {
  key: 'root',
  version: 1,
  storage,
  // Whitelist only auth state (token + user)
  whitelist: ['auth'],
  // Blacklist any slices we don't want to persist
  blacklist: ['interview', 'app'],
}

// Create a persistReducer HOC for the auth reducer
export const persistAuthReducer = (reducer) => {
  return persistReducer(persistConfig, reducer)
}

// Create persistStore function to be used in the app
export const createPersistStore = (store) => {
  persistStore(store)
  return store
}