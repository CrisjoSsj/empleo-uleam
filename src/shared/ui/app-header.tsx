"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { ChevronDown, LogOut } from "lucide-react";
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
import { Avatar } from "./avatar";
import { BrandMark } from "./brand-mark";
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
      <ul className="flex items-stretch gap-7">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isCurrent(pathname, item.href, items) ? "page" : undefined}
              className="relative flex h-16 items-center text-base font-medium text-muted-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-t-full after:bg-brand-accent after:transition-transform after:duration-300 after:ease-out hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:after:scale-x-100"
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
      data-tab-bar
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul
        className="mx-auto grid max-w-lg"
        style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
      >
        {items.map(({ href, label, shortLabel, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isCurrent(pathname, href, items) ? "page" : undefined}
              aria-label={label}
              className="relative flex min-h-15 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground before:absolute before:top-0 before:h-[3px] before:w-10 before:scale-x-0 before:rounded-b-full before:bg-brand-accent before:transition-transform before:duration-300 before:ease-out aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:before:scale-x-100"
            >
              <Icon aria-hidden="true" className="size-6" />
              {shortLabel ?? label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const BAR = "mx-auto flex h-16 max-w-6xl items-center gap-x-10 px-4 md:px-6";

function Brand() {
  return (
    <>
      <BrandMark className="size-8" />
      <span className="text-lg font-bold tracking-tight whitespace-nowrap">Empleo ULEAM</span>
    </>
  );
}

// Encabezado estático mientras llega la ruta: en rutas dinámicas usePathname() solo existe al abrir la página.
export function AppHeaderFallback() {
  return (
    <header className="border-b bg-background">
      <div className={BAR}>
        <span className="flex items-center gap-2">
          <Brand />
        </span>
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
  const fullName = session.status === "authenticated" ? `${session.user.firstNames} ${session.user.lastNames}` : "";
  // En el inicio público la foto de portada empieza detrás del encabezado.
  const isOverPhoto = pathname === "/";

  return (
    <>
      <header
        className={cn(
          "z-30",
          isOverPhoto ? "relative text-hero-ink" : "sticky top-0 border-b bg-background text-foreground",
        )}
      >
        <div className={BAR}>
          <Link
            href={
              session.status === "authenticated"
                ? ROLE_HOME[session.user.role]
                : "/"
            }
            className="flex min-h-11 items-center gap-2 rounded-md"
          >
            <Brand />
          </Link>
          <DesktopNav items={items} pathname={pathname} />
          <div className="ml-auto flex items-center gap-2">
            {session.status === "anonymous" && pathname !== "/ingresar" && (
              <Link
                href="/ingresar"
                className={cn(
                  buttonVariants({ variant: isOverPhoto ? "default" : "outline" }),
                  isOverPhoto && "bg-brand text-brand-foreground hover:bg-brand/90 dark:bg-primary dark:text-primary-foreground",
                )}
              >
                Ingresar
              </Link>
            )}
            {session.status === "authenticated" && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="flex h-11 items-center gap-2 rounded-full pr-1 hover:bg-muted md:pr-3"
                >
                  <Avatar name={fullName} className="size-10 text-sm" />
                  <span className="font-medium text-foreground max-md:sr-only">
                    <span className="sr-only">Cuenta de </span>
                    {session.user.firstNames.split(" ")[0]}
                  </span>
                  <ChevronDown aria-hidden="true" className="hidden size-4 text-muted-foreground md:block" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="space-y-0.5">
                      <span className="block truncate text-base font-semibold text-foreground">
                        {fullName}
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
