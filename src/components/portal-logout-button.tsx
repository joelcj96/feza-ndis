"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PortalLogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogout() {
    setIsSubmitting(true);

    try {
      await fetch("/api/portal/auth/logout", {
        method: "POST",
      });
    } finally {
      router.push("/portal/login");
      router.refresh();
      setIsSubmitting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isSubmitting}
      className="button-secondary whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-70"
    >
      {isSubmitting ? "Signing Out..." : "Sign Out"}
    </button>
  );
}