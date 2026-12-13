import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import "./index.css";
import { IS_STATIC } from "./static/mode";

async function start() {
  if (IS_STATIC) {
    // Online edition: the "server" is a file in the browser. Dead code in the normal build.
    const { installApiShim } = await import("./static/installShim");
    installApiShim();
  }
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "");
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
}

void start();
