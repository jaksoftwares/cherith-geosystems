"use client";

import { useState } from "react";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminTopbar } from "@/components/admin/topbar";

/** Client frame for the admin panel: sidebar, mobile drawer, topbar and content area. */
export function AdminShell({ children, unreadCount = 0 }: { children: React.ReactNode; unreadCount?: number }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="admin-theme flex min-h-screen bg-gray-50 font-sans text-gray-900">
      <AdminSidebar unreadCount={unreadCount} />
      <AdminSidebar isMobile unreadCount={unreadCount} isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar onMenuClick={() => setIsMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6">{children}</main>
        <footer className="border-t border-gray-200 px-4 py-4 text-caption text-gray-400 md:px-6">
          &copy; {new Date().getFullYear()} Cherith GeoSystems
        </footer>
      </div>
    </div>
  );
}
