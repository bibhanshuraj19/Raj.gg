import dynamic from "next/dynamic";
import { ComponentType, useEffect, useRef, useState } from "react";

const all = () => import("./all");

/** A scene that is downloaded only when the reader gets close to it. They share one file, because they share the renderer. */
function onApproach<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  const Scene = dynamic<Props>(load, { ssr: false });

  return function Scene3D(props: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [close, setClose] = useState(false);
    useEffect(() => {
      if (!ref.current || !window.IntersectionObserver) return;
      const io = new IntersectionObserver(([e]) => e.isIntersecting && setClose(true), { rootMargin: "250px" });
      io.observe(ref.current);
      return () => io.disconnect();
    }, []);
    return close ? <Scene {...props} /> : <div ref={ref} className="scene" />;
  };
}

export const StoryScene = onApproach(() => all().then((m) => m.StoryScene));
export const GradingScene = onApproach(() => all().then((m) => m.GradingScene));
export const LibraryScene = onApproach(() => all().then((m) => m.LibraryScene));
export const ShieldScene = onApproach(() => all().then((m) => m.ShieldScene));
export const ScriptScene = onApproach(() => all().then((m) => m.ScriptScene));
export const InspectionScene = onApproach(() => all().then((m) => m.InspectionScene));
