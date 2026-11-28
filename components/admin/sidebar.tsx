"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Map,
  FileText,
  Briefcase,
  Settings,
  LogOut,
  Users,
  Globe,
  HardHat,
  Mail,
  Quote,
  X,
  UserCircle,
  Images,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { signOut } from "@/app/auth/actions";
import { cn } from "@/lib/cn";

type NavItem = { name: string; href: string; icon: React.ComponentType<{ className?: string }>; badge?: "unread" };

const navigation: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { name: "Inbox", href: "/admin/inbox", icon: Mail, badge: "unread" },
    ],
  },
  {
    title: "Content",
    items: [
      { name: "Services", href: "/admin/services", icon: Map },
      { name: "Projects", href: "/admin/projects", icon: Briefcase },
      { name: "Blog", href: "/admin/blog", icon: FileText },
      { name: "Media library", href: "/admin/media", icon: Images },
    ],
  },
  {
    title: "Site sections",
    items: [
      { name: "Team & partners", href: "/admin/partners", icon: Users },
      { name: "Testimonials", href: "/admin/testimonials", icon: Quote },
      { name: "Regional reach", href: "/admin/regional", icon: Globe },
    ],
  },
  {
    title: "Settings",
    items: [
      { name: "Site settings", href: "/admin/settings", icon: Settings },
      { name: "My account", href: "/admin/account", icon: UserCircle },
    ],
  },
  {
    title: "Internal",
    items: [{ name: "Assets inventory", href: "/admin/assets", icon: HardHat }],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({ onClose, showClose, unreadCount = 0 }: { onClose?: () => void; showClose?: boolean; unreadCount?: number }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-brand-blue">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/admin" onClick={onClose} className="flex items-center gap-3">
          <span className="relative h-8 w-8 flex-shrink-0">
            <Image src="/logos/4_cherith_monochrome_white.svg" alt="" fill className="object-contain" />
          </span>
          <span className="leading-tight">
            <span className="block font-cherith text-body font-semibold tracking-wide text-white">CHERITH</span>
            <span className="block text-caption text-white/60">Admin</span>
          </span>
        </Link>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-control p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Admin">
        {navigation.map((group) => (
          <div key={group.title ?? "main"}>
            {group.title && <p className="mb-1.5 px-3 text-overline uppercase text-white/50">{group.title}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-3 rounded-control px-3 text-label transition-colors",
                        active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1">{item.name}</span>
                      {item.badge === "unread" && unreadCount > 0 && (
                        <span
                          className="min-w-5 rounded-full bg-brand-red px-1.5 text-center text-caption font-semibold tabular-nums text-white"
                          aria-label={`${unreadCount} unread`}
                        >
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <form action={signOut}>
          <button
            type="submit"
            className="flex h-9 w-full items-center gap-3 rounded-control px-3 text-label text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

interface AdminSidebarProps {
  unreadCount?: number;
  isOpen?: boolean;
  onClose?: () => void;
  isMobile?: boolean;
}

export function AdminSidebar({ isOpen, onClose, isMobile, unreadCount }: AdminSidebarProps) {
  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-[60] bg-gray-900/40 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed inset-y-0 left-0 z-[70] w-64 shadow-xl lg:hidden"
            >
              <SidebarContent onClose={onClose} showClose unreadCount={unreadCount} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    );
  }

  return (
    <aside className="sticky top-0 z-50 hidden h-screen w-60 flex-shrink-0 lg:block">
      <SidebarContent unreadCount={unreadCount} />
    </aside>
  );
}
