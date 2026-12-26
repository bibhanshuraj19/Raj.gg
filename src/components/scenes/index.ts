import dynamic from "next/dynamic";

/* Every scene comes in one download, because they share the renderer. Nothing here loads until the page is up. */
const all = () => import("./all");

export const Garden = dynamic(() => all().then((m) => m.Garden), { ssr: false });
export const StoryScene = dynamic(() => all().then((m) => m.StoryScene), { ssr: false });
export const GradingScene = dynamic(() => all().then((m) => m.GradingScene), { ssr: false });
export const LibraryScene = dynamic(() => all().then((m) => m.LibraryScene), { ssr: false });
export const ShieldScene = dynamic(() => all().then((m) => m.ShieldScene), { ssr: false });
export const ScriptScene = dynamic(() => all().then((m) => m.ScriptScene), { ssr: false });
export const InspectionScene = dynamic(() => all().then((m) => m.InspectionScene), { ssr: false });
export const EnsoScene = dynamic(() => all().then((m) => m.EnsoScene), { ssr: false });
