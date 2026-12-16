import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import App from "./App.tsx";
import StoreProvider from "./store/StoreProvider.tsx";
import AuthInitializer from "./features/auth/AuthInitializer.tsx";
import OnboardingInitializer from "./features/onboarding/OnboardingInitializer.tsx";
import { ThemeProvider } from "./components/theme/ThemeProvider.tsx";
import NetworkGate from "./components/system/NetworkGate.tsx";
import BackendHealthGate from "./components/system/BackendHealthGate.tsx";
import ClickRipple from "./components/common/ClickRipple.tsx";
import SmoothCursor from "./components/common/SmoothCursor.tsx";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

root.render(
  <StrictMode>
    <StoreProvider>
      <ThemeProvider defaultTheme="light" storageKey="hs-admin-theme">
        <NetworkGate>
        <BackendHealthGate>
          <AuthInitializer>
            <BrowserRouter>
              <App />
              <OnboardingInitializer />
              <ClickRipple />
              <SmoothCursor />
              <Toaster position="top-right" richColors closeButton />
            </BrowserRouter>
          </AuthInitializer>
        </BackendHealthGate>
        </NetworkGate>
      </ThemeProvider>
    </StoreProvider>
  </StrictMode>,
);
