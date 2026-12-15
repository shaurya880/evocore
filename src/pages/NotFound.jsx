import React from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <span className="not-found-code">404</span>
      <h1>This page isn’t here</h1>
      <p>Check the address or head back to the start.</p>
      <Link className="btn primary btn-md" to="/"><Icon name="home" size={16} />Go to home</Link>
    </main>
  );
}
