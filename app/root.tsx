import type { ReactNode } from "react";
import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./ui/tokens.css";
import "./ui/base.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { SiteLinks } from "./ui/SiteLinks";
import { ThemeSwitch } from "./ui/ThemeSwitch";
import { PAGE_ADDRESS_SCRIPT, THEME_SCRIPT } from "./ui/theme";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PAGE_ADDRESS_SCRIPT }} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:," />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

// The site's Content Security Policy allows no inline style elements. Base UI would add one to hide
// scrollbars inside open popups; disableStyleElements turns that off, so popups keep working and only
// the scrollbar styling is lost.
export default function App() {
  return (
    <CSPProvider disableStyleElements>
      <header className="site-header">
        <div className="site-header__start">
          <Link to="/" className="site-header__wordmark">
            Crypts
          </Link>
          <nav aria-label="Site" className="site-header__nav">
            <SiteLinks variant="header" />
          </nav>
        </div>
        <ThemeSwitch />
      </header>
      <main className="site-main">
        <nav aria-label="Site links" className="site-links-row">
          <SiteLinks variant="header" />
        </nav>
        <Outlet />
      </main>
    </CSPProvider>
  );
}
