"use client";

import dynamic from "next/dynamic";

const Loading = () => <div className="grid h-full w-full animate-pulse place-items-center bg-slate-100 text-sm text-slate-400">Loading map…</div>;

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: Loading });
export const MapPicker = dynamic(() => import("./MapView").then((m) => m.MapPicker), { ssr: false, loading: Loading });
export default MapView;
