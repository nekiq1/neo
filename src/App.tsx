import { lazy, Suspense, useEffect, useState } from "react";
import { useData } from "./data";
import Site from "./site/Site";

const Admin = lazy(() => import("./admin/Admin"));

export default function App() {
  const data = useData();
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const h = () => setHash(window.location.hash);
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  if (hash === "#admin" || hash === "#edit") return <Suspense fallback={<p className="wrap loading">Открываю админку…</p>}><Admin /></Suspense>;
  return <Site data={data} privacy={hash === "#privacy"} />;
}
