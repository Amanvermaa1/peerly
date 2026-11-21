import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { initializeAuth } from "./Features/Auth/authInit";
import { store } from "./App/Store";

const render = () => {
  ReactDOM.createRoot(document.getElementById("root")).render(<App />);
};

initializeAuth(store.dispatch).finally(render);
