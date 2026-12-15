import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import App from "./App";
import "./styles.css";
import { AppStateProvider } from "./context/AppStateContext";
import { ThemeProvider } from "./context/ThemeContext";
import { store } from "./state/store";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <AppStateProvider>
      <ThemeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
    </AppStateProvider>
  </Provider>
);
