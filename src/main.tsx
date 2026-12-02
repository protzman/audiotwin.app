import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import "./index.css";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { router } from "./router";
import PreviewBar from "@/components/PreviewBar";
import ConsentBanner from "@/components/ConsentBanner";

document.documentElement.classList.add("dark");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster position="top-center" theme="dark" />
      <PreviewBar />
      <ConsentBanner />
    </AuthProvider>
  </StrictMode>,
);
