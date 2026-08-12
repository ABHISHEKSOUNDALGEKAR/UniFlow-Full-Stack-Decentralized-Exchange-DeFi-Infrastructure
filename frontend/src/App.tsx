import { Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { SwapPage } from "@/pages/SwapPage";
import { PoolPage } from "@/pages/PoolPage";
import { FarmPage } from "@/pages/FarmPage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<SwapPage />} />
        <Route path="/pool" element={<PoolPage />} />
        <Route path="/farm" element={<FarmPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Route>
    </Routes>
  );
}
