import { NavLink, Outlet } from "react-router-dom";
import clsx from "clsx";
import { WalletButton } from "./WalletButton";

const NAV_ITEMS = [
  { to: "/", label: "Swap" },
  { to: "/pool", label: "Pool" },
  { to: "/farm", label: "Farm" },
  { to: "/analytics", label: "Analytics" },
];

export function Layout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <span className="inline-block h-7 w-7 rounded-full bg-gradient-to-br from-accent-500 to-cyan-400" />
              UniFlow
            </div>
            <nav className="hidden gap-1 sm:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    clsx(
                      "rounded-lg px-3 py-2 text-sm font-medium transition",
                      isActive ? "bg-base-800 text-white" : "text-slate-400 hover:text-white"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <WalletButton />
        </div>
        <nav className="flex gap-1 border-t border-white/5 px-4 py-2 sm:hidden">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                clsx(
                  "flex-1 rounded-lg px-2 py-2 text-center text-xs font-medium",
                  isActive ? "bg-base-800 text-white" : "text-slate-400"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-6xl px-6 py-10 text-center text-xs text-slate-500">
        UniFlow is a demo AMM &amp; DeFi stack for local/testnet use. Not audited — do not use with real funds.
      </footer>
    </div>
  );
}
