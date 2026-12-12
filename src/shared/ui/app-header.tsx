"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { LogOut, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_HOME, ROLE_LABEL, useSession } from "@/features/auth/session";
import { ROLE_NAVIGATION, type NavItem } from "./navigation";

const MIN_ITEMS_FOR_TAB_BAR = 2;

function isActive(pathname: string, href: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

// Con rutas anidadas (/admin y /admin/indicadores) solo la entrada más específica queda activa.
function isCurrent(pathname: string, href: string, items: readonly NavItem[]): boolean {
  if (!isActive(pathname, href)) return false;
  return !items.some(
    (other) => other.href.length > href.length && isActive(pathname, other.href),
  );
}

function DesktopNav({
  items,
  pathname,
}: {
  readonly items: readonly NavItem[];
  readonly pathname: string;
}) {
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isCurrent(pathname, item.href, items) ? "page" : undefined}
              className="flex h-11 items-center rounded-full px-4 text-base text-brand-foreground/85 hover:bg-white/10 hover:text-brand-foreground aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold aria-[current=page]:text-brand-foreground"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Barra inferior en el móvil (zona del pulgar); solo aparece con dos o más destinos.
function MobileTabBar({
  items,
  pathname,
}: {
  readonly items: readonly NavItem[];
  readonly pathname: string;
}) {
  if (items.length < MIN_ITEMS_FOR_TAB_BAR) return null;
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul
        className="mx-auto grid max-w-lg"
        style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
      >
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent(pathname, href, items) ? "page" : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            >
              <Icon aria-hidden="true" className="size-6" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Encabezado estático mientras llega la ruta: en rutas dinámicas usePathname() solo existe al abrir la página.
export function AppHeaderFallback() {
  return (
    <header className="bg-brand text-brand-foreground">
      <div className="mx-auto flex h-16 max-w-5xl items-center px-4 md:px-6">
        <span className="text-lg font-bold">Empleo ULEAM</span>
      </div>
    </header>
  );
}

export function AppHeader() {
  const session = useSession();
  const pathname = usePathname();
  const items =
    session.status === "authenticated"
      ? ROLE_NAVIGATION[session.user.role]
      : [];

  return (
    <>
      <header className="bg-brand text-brand-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
          <Link
            href={
              session.status === "authenticated"
                ? ROLE_HOME[session.user.role]
                : "/"
            }
            className="flex items-baseline gap-2 rounded-md text-lg font-bold"
          >
            Empleo ULEAM
            <span className="hidden text-sm font-normal text-brand-foreground/80 sm:inline">
              Bolsa de empleo y centro de negocios
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <DesktopNav items={items} pathname={pathname} />
            {session.status === "anonymous" && (
              <Link
                href="/ingresar"
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "text-brand-foreground hover:bg-white/10 hover:text-brand-foreground",
                )}
              >
                Ingresar
              </Link>
            )}
            {session.status === "authenticated" && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Cuenta de ${session.user.firstNames}`}
                  className="flex size-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <UserRound aria-hidden="true" className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="space-y-0.5">
                      <span className="block truncate text-base font-semibold text-foreground">
                        {session.user.firstNames} {session.user.lastNames}
                      </span>
                      <span className="block truncate">
                        {session.user.email}
                      </span>
                      <span className="block">
                        {ROLE_LABEL[session.user.role]}
                      </span>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <MenuPrimitive.LinkItem
                    render={<Link href="/salir" />}
                    closeOnClick
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-base outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4"
                  >
                    <LogOut aria-hidden="true" />
                    Cerrar sesión
                  </MenuPrimitive.LinkItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>
      <MobileTabBar items={items} pathname={pathname} />
    </>
  );
}
