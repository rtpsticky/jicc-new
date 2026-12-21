"use client";

import { useState, type ReactNode } from "react";
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  safePolygon,
  shift,
  size,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
  useTransitionStyles,
  type Placement,
} from "@floating-ui/react";
import { cn } from "@/lib/utils";

/**
 * แสดงรายละเอียดเมื่อชี้เมาส์ (หรือ focus ด้วยคีย์บอร์ด)
 * ใช้ portal + ตำแหน่ง fixed จึงไม่ถูกตัดโดยตารางที่ scroll ได้
 */
export default function HoverCard({
  content,
  children,
  placement = "bottom-start",
  className,
  width = "md",
}: {
  content: ReactNode;
  children: ReactNode;
  placement?: Placement;
  className?: string;
  width?: "sm" | "md" | "lg";
}) {
  const [open, setOpen] = useState(false);
  const { refs: floatingRefs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    strategy: "fixed",
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(8),
      flip({ padding: 12 }),
      shift({ padding: 12 }),
      size({
        padding: 12,
        apply({ availableHeight, elements }) {
          elements.floating.style.maxHeight = `${Math.max(160, availableHeight)}px`;
        },
      }),
    ],
  });
  const { setReference, setFloating } = floatingRefs;
  const hover = useHover(context, { delay: { open: 180, close: 80 }, handleClose: safePolygon(), mouseOnly: true });
  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "tooltip" });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);
  const { isMounted, styles } = useTransitionStyles(context, {
    duration: 140,
    initial: { opacity: 0, transform: "translateY(4px) scale(0.98)" },
  });

  return (
    <>
      <span ref={setReference} {...getReferenceProps()} className={cn("cursor-default", className)}>
        {children}
      </span>
      {isMounted && (
        <FloatingPortal>
          <div ref={setFloating} style={floatingStyles} {...getFloatingProps()} className="z-[70]">
            <div
              style={styles}
              className={cn(
                "max-h-[inherit] overflow-auto rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/[0.02]",
                { sm: "w-64", md: "w-80", lg: "w-[26rem]" }[width],
                "max-w-[calc(100vw-24px)]",
              )}
            >
              {content}
            </div>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}
