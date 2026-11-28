"use client";

import { useState, useEffect } from "react";
import { getUnreadNotifications, Notification } from "@/lib/api/notifications";
import { formatDistanceToNow } from "date-fns";
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, UserCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { signOut } from "@/app/auth/actions";
import Link from "next/link";
import { cn } from "@/lib/cn";

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Dashboard",
  blog: "Blog",
  services: "Services",
  projects: "Projects",
  inbox: "Inbox",
  settings: "Site settings",
  partners: "Partners & teams",
  regional: "Regional reach",
  testimonials: "Testimonials",
  assets: "Assets inventory",
  new: "New",
  edit: "Edit",
  account: "My account",
  media: "Media library",
};

/** Builds readable breadcrumbs; IDs and slugs collapse into a single "Edit" crumb. */
function buildBreadcrumbs(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: { href: string; label: string }[] = [];

  segments.forEach((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const known = SEGMENT_LABELS[segment];
    if (known) {
      if (segment === "edit" && crumbs.at(-1)?.label === "Edit") return;
      crumbs.push({ href, label: known });
    } else if (crumbs.at(-1)?.label !== "Edit") {
      // An id or slug: the page itself is the edit screen for that item.
      crumbs.push({ href, label: "Edit" });
    }
  });

  return crumbs;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function AdminTopbar({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const { profile } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Refresh on first load, and when entering or leaving the inbox (where leads get read).
  const onInbox = pathname.startsWith("/admin/inbox");
  useEffect(() => {
    getUnreadNotifications().then(setNotifications).catch(console.error);
  }, [onInbox]);

  const breadcrumbs = buildBreadcrumbs(pathname);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-gray-200 text-gray-700 hover:bg-gray-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-label md:flex">
          {breadcrumbs.map((item, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={item.href} className="flex min-w-0 items-center gap-1.5">
                {isLast ? (
                  <span className="truncate text-gray-900" aria-current="page">
                    {item.label}
                  </span>
                ) : (
                  <Link href={item.href} className="truncate text-gray-500 hover:text-brand-blue">
                    {item.label}
                  </Link>
                )}
                {!isLast && <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-gray-300" />}
              </span>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label={notifications.length ? `${notifications.length} unread leads` : "No unread leads"}
            aria-expanded={showNotifications}
            className={cn(
              "relative inline-flex h-9 w-9 items-center justify-center rounded-control transition-colors",
              showNotifications ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            )}
          >
            <Bell className="h-5 w-5" />
            {notifications.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-red ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <>
              <div className="fixed inset-0 z-0" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 z-10 mt-2 w-80 overflow-hidden rounded-card border border-gray-200 bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <p className="text-section-title text-gray-900">Unread leads</p>
                  {notifications.length > 0 && <span className="text-caption text-gray-500">{notifications.length}</span>}
                </div>
                <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-caption text-gray-500">You&apos;re all caught up.</p>
                  ) : (
                    notifications.map((notif) => (
                      <Link
                        href="/admin/inbox"
                        key={`${notif.type}-${notif.id}`}
                        onClick={() => setShowNotifications(false)}
                        className="block px-4 py-3 hover:bg-gray-50"
                      >
                        <p className="text-body text-gray-900">{notif.title}</p>
                        <p className="mt-0.5 text-caption text-gray-500">
                          {notif.type} · {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
                <Link
                  href="/admin/inbox"
                  onClick={() => setShowNotifications(false)}
                  className="block border-t border-gray-100 px-4 py-2.5 text-center text-label text-brand-blue hover:bg-gray-50"
                >
                  Open Inbox
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="mx-1 h-6 w-px bg-gray-200" />

        {/* User menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-expanded={showUserMenu}
            className={cn(
              "flex items-center gap-2.5 rounded-control py-1 pl-1 pr-2 transition-colors",
              showUserMenu ? "bg-gray-100" : "hover:bg-gray-100"
            )}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-blue text-caption font-semibold text-white">
              {profile?.full_name ? getInitials(profile.full_name) : "A"}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-label text-gray-900">{profile?.full_name || "Admin"}</span>
              <span className="block text-caption capitalize text-gray-500">{profile?.role || "admin"}</span>
            </span>
            <ChevronDown className={cn("h-4 w-4 text-gray-400 transition-transform", showUserMenu && "rotate-180")} />
          </button>

          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-0" onClick={() => setShowUserMenu(false)} />
              <div className="absolute right-0 z-10 mt-2 w-60 overflow-hidden rounded-card border border-gray-200 bg-white shadow-lg">
                <div className="border-b border-gray-100 px-4 py-3">
                  <p className="text-label text-gray-900">{profile?.full_name || "Admin"}</p>
                  <p className="truncate text-caption text-gray-500">{profile?.email}</p>
                </div>
                <div className="border-b border-gray-100 p-1">
                  <Link
                    href="/admin/account"
                    onClick={() => setShowUserMenu(false)}
                    className="flex h-9 w-full items-center gap-2.5 rounded-control px-3 text-label text-gray-700 hover:bg-gray-100"
                  >
                    <UserCircle className="h-4 w-4" />
                    My account
                  </Link>
                </div>
                <form action={signOut} className="p-1">
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center gap-2.5 rounded-control px-3 text-label text-gray-700 hover:bg-gray-100"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
