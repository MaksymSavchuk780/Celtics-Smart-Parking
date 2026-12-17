import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { syncServerParking } from "./parking";
import "./index.css";

void syncServerParking();
// 1 s keeps the live sensor demo snappy; GET /map is one small SQLite query.
window.setInterval(() => void syncServerParking(), 1000);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
