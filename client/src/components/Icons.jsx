function Svg({ size = 20, strokeWidth = 1.8, children, ...rest }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Paisa brand mark: concentric finance arcs in midnight navy, sky, teal, and coral. */
export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <rect width="36" height="36" rx="10" fill="#1a2232" />
      <circle
        cx="18"
        cy="18"
        r="11.5"
        fill="none"
        stroke="#3894ff"
        strokeWidth="3"
        strokeDasharray="48 25"
        strokeLinecap="round"
        transform="rotate(-90 18 18)"
      />
      <circle
        cx="18"
        cy="18"
        r="7.6"
        fill="none"
        stroke="#00a9b5"
        strokeWidth="2.8"
        strokeDasharray="31 18"
        strokeLinecap="round"
        transform="rotate(35 18 18)"
      />
      <circle
        cx="18"
        cy="18"
        r="3.9"
        fill="none"
        stroke="#ef6c68"
        strokeWidth="2.6"
        strokeDasharray="15 11"
        strokeLinecap="round"
        transform="rotate(145 18 18)"
      />
    </svg>
  );
}

export const IconOverview = (props) => (
  <Svg {...props}>
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </Svg>
);

export const IconTransactions = (props) => (
  <Svg {...props}>
    <path d="M8 3 4 7l4 4" />
    <path d="M4 7h16" />
    <path d="m16 21 4-4-4-4" />
    <path d="M20 17H4" />
  </Svg>
);

export const IconBudget = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconPlus = (props) => (
  <Svg {...props}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Svg>
);

export const IconSearch = (props) => (
  <Svg {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.6-3.6" />
  </Svg>
);

export const IconChevronLeft = (props) => (
  <Svg {...props}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
);

export const IconChevronRight = (props) => (
  <Svg {...props}>
    <path d="m9 18 6-6-6-6" />
  </Svg>
);

export const IconChevronDown = (props) => (
  <Svg {...props}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const IconEdit = (props) => (
  <Svg {...props}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
  </Svg>
);

export const IconTrash = (props) => (
  <Svg {...props}>
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M10 11v6M14 11v6" />
  </Svg>
);

export const IconClose = (props) => (
  <Svg {...props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
);

export const IconCheck = (props) => (
  <Svg {...props}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
);

export const IconAlert = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5" />
    <path d="M12 16.5h.01" strokeWidth="2.4" />
  </Svg>
);

export const IconArrowUpRight = (props) => (
  <Svg {...props}>
    <path d="M7 17 17 7" />
    <path d="M8 7h9v9" />
  </Svg>
);

export const IconArrowDownRight = (props) => (
  <Svg {...props}>
    <path d="m7 7 10 10" />
    <path d="M17 8v9H8" />
  </Svg>
);

export const IconArrowRight = (props) => (
  <Svg {...props}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </Svg>
);

export const IconTrend = (props) => (
  <Svg {...props}>
    <path d="m3 17 6-6 4 4 8-8" />
    <path d="M15 7h6v6" />
  </Svg>
);

export const IconCalendar = (props) => (
  <Svg {...props}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
  </Svg>
);

export const IconWallet = (props) => (
  <Svg {...props}>
    <path d="M4 7a2 2 0 0 1 2-2h11v4" />
    <path d="M4 7v11a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2Z" />
    <path d="M16 13.5h.01" strokeWidth="2.6" />
  </Svg>
);

export const IconRefresh = (props) => (
  <Svg {...props}>
    <path d="M20 11a8 8 0 0 0-14.9-3" />
    <path d="M4 4v4h4" />
    <path d="M4 13a8 8 0 0 0 14.9 3" />
    <path d="M20 20v-4h-4" />
  </Svg>
);

export const IconReceipt = (props) => (
  <Svg {...props}>
    <path d="M5 3v18l2.5-1.5L10 21l2-1.5L14 21l2.5-1.5L19 21V3l-2.5 1.5L14 3l-2 1.5L10 3 7.5 4.5Z" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </Svg>
);

export const IconPie = (props) => (
  <Svg {...props}>
    <path d="M12 3v9h9" />
    <path d="M20.5 15A9 9 0 1 1 9 3.5" />
  </Svg>
);

/* ------------------------------- Categories ------------------------------ */

export const IconFood = (props) => (
  <Svg {...props}>
    <path d="M4 3v6a2.5 2.5 0 0 0 5 0V3" />
    <path d="M6.5 3v18" />
    <path d="M17.5 3c-2 1.8-2.5 5.5-.5 8v10" />
    <path d="M17.5 3c2 1.8 2.5 5.5.5 8" />
  </Svg>
);

export const IconHome = (props) => (
  <Svg {...props}>
    <path d="m3 10.5 9-7.5 9 7.5" />
    <path d="M5.5 9.5V20h13V9.5" />
    <path d="M10 20v-5.5h4V20" />
  </Svg>
);

export const IconCar = (props) => (
  <Svg {...props}>
    <path d="M5.5 12 7 7h10l1.5 5" />
    <rect x="3" y="12" width="18" height="5.5" rx="1.5" />
    <path d="M6 17.5V20M18 17.5V20" />
    <path d="M6.5 15h.01M17.5 15h.01" strokeWidth="2.4" />
  </Svg>
);

export const IconBag = (props) => (
  <Svg {...props}>
    <path d="M5.5 8h13l1 12.5h-15Z" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </Svg>
);

export const IconZap = (props) => (
  <Svg {...props}>
    <path d="M13 2.5 4.5 14H11l-1 7.5L18.5 10H12l1-7.5Z" />
  </Svg>
);

export const IconHeart = (props) => (
  <Svg {...props}>
    <path d="M12 20.5S4.5 16 4.5 9.8A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 16 12 20.5 12 20.5Z" />
  </Svg>
);

export const IconPlay = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="m10 8 6 4-6 4Z" />
  </Svg>
);

export const IconPlane = (props) => (
  <Svg {...props}>
    <path d="M10.5 3.5a1.5 1.5 0 0 1 3 0V9l8 4.8v2.2l-8-2.3V19l2.5 1.6V22L12 21l-4 1.4V20.6L10.5 19v-5.3l-8 2.3v-2.2L10.5 9Z" />
  </Svg>
);

export const IconBook = (props) => (
  <Svg {...props}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
  </Svg>
);

export const IconCircleDots = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="2.6" />
  </Svg>
);

export const IconBriefcase = (props) => (
  <Svg {...props}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M3 12.5h18" />
  </Svg>
);

export const IconLaptop = (props) => (
  <Svg {...props}>
    <rect x="4" y="5" width="16" height="11" rx="1.5" />
    <path d="M2 19h20" />
  </Svg>
);

export const IconBuilding = (props) => (
  <Svg {...props}>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01" strokeWidth="2.4" />
    <path d="M10 21v-2.5h4V21" />
  </Svg>
);

export const IconPercent = (props) => (
  <Svg {...props}>
    <path d="M19 5 5 19" />
    <circle cx="7.5" cy="7.5" r="2.2" />
    <circle cx="16.5" cy="16.5" r="2.2" />
  </Svg>
);

export const IconGift = (props) => (
  <Svg {...props}>
    <rect x="3" y="8" width="18" height="4" />
    <path d="M5 12v9h14v-9" />
    <path d="M12 8v13" />
    <path d="M12 8S10.5 4 8 4a2 2 0 0 0 0 4h4Zm0 0s1.5-4 4-4a2 2 0 0 1 0 4h-4Z" />
  </Svg>
);
