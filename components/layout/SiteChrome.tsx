"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import CompanyProfileModal from "@/components/ui/CompanyProfileModal";

/** The navbar and the company-profile pop-up it opens: the only page-level state. */
export default function SiteChrome() {
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <>
      <Navbar onOpenProfile={() => setProfileOpen(true)} />
      <CompanyProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
