// Line icons for the engine (24px grid, 1.6 stroke, currentColor).
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export type IconName = "home" | "drafts" | "reference" | "voice" | "channels" | "search" | "growth" | "upload" | "video" | "link" | "menu" | "close" | "arrow" | "check";

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...P}>
      {name === "home" && <><path d="M4 11l8-6 8 6" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></>}
      {name === "drafts" && <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4" /></>}
      {name === "reference" && <><rect x="3.5" y="5" width="11" height="14" rx="1.5" /><path d="M14.5 9h4a1.5 1.5 0 011.5 1.5V19" /><path d="M6.5 15l2.5-3 2 2.5 1.5-1.5 2 2" /><circle cx="8" cy="9" r="1.2" /></>}
      {name === "voice" && <><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.5" /></>}
      {name === "channels" && <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" /></>}
      {name === "search" && <><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /><path d="M8.5 11h5M11 8.5v5" /></>}
      {name === "growth" && <><path d="M4 18l5.5-5.5 3.5 3.5L20 9" /><path d="M15 9h5v5" /></>}
      {name === "upload" && <><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" /><path d="M5 14v5h14v-5" /></>}
      {name === "video" && <><rect x="3.5" y="6" width="12" height="12" rx="1.5" /><path d="M15.5 10.5l5-3v9l-5-3" /></>}
      {name === "link" && <><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></>}
      {name === "menu" && <path d="M4 7h16M4 12h16M4 17h16" />}
      {name === "close" && <path d="M6 6l12 12M18 6L6 18" />}
      {name === "arrow" && <path d="M5 12h14M13 6l6 6-6 6" />}
      {name === "check" && <path d="M5 12.5l4.5 4.5L19 7.5" />}
    </svg>
  );
}
