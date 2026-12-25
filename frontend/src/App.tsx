import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="wrap">
          <Link to="/" className="brand">
            <img src="/logos/lokt-light.png" alt="Lokt" width="1290" height="600" />
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Policies
            </NavLink>
            <NavLink to="/chat">Ask</NavLink>
          </nav>
        </div>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chat" element={<Chat />} />
        </Routes>
      </main>
    </div>
  );
}
