import type { SVGProps } from "react";

type IconName =
  | "personal-care"
  | "community"
  | "transport"
  | "household"
  | "shield"
  | "spark"
  | "clock"
  | "arrow"
  | "calendar"
  | "bell"
  | "team"
  | "document";

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
};

export function Icon({ name, className, ...props }: IconProps) {
  const shared = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
    ...props,
  };

  switch (name) {
    case "personal-care":
      return (
        <svg {...shared}>
          <path d="M12 4.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5Z" />
          <path d="M7.5 20v-3.2a3.3 3.3 0 0 1 3.3-3.3h2.4a3.3 3.3 0 0 1 3.3 3.3V20" />
          <path d="M9.5 11.5 8 9.8a2.4 2.4 0 0 1 3.8-2.8L12 7.3l.2-.3A2.4 2.4 0 1 1 16 9.8l-1.5 1.7" />
        </svg>
      );
    case "community":
      return (
        <svg {...shared}>
          <path d="M7 19v-1.2A2.8 2.8 0 0 1 9.8 15h4.4A2.8 2.8 0 0 1 17 17.8V19" />
          <path d="M12 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6Z" />
          <path d="M4 17v-.6A2.4 2.4 0 0 1 6.4 14H7" />
          <path d="M17 14h.6A2.4 2.4 0 0 1 20 16.4v.6" />
          <path d="M6.5 11.2a2.2 2.2 0 1 0 0-4.4" />
          <path d="M17.5 11.2a2.2 2.2 0 1 1 0-4.4" />
        </svg>
      );
    case "transport":
      return (
        <svg {...shared}>
          <path d="M6 16V9.6c0-.9.5-1.7 1.3-2.1l3.7-1.9a2 2 0 0 1 1.8 0l3.7 1.9c.8.4 1.3 1.2 1.3 2.1V16" />
          <path d="M5 16h14" />
          <path d="M8 16a2 2 0 1 0 0 4a2 2 0 0 0 0-4Z" />
          <path d="M16 16a2 2 0 1 0 0 4a2 2 0 0 0 0-4Z" />
          <path d="M8.5 10h7" />
        </svg>
      );
    case "household":
      return (
        <svg {...shared}>
          <path d="m4 11.5 8-6 8 6" />
          <path d="M6.5 10.5V19h11v-8.5" />
          <path d="M10 19v-4.5h4V19" />
          <path d="M9 8.5h6" />
        </svg>
      );
    case "shield":
      return (
        <svg {...shared}>
          <path d="M12 3.5 5.5 6v5.6c0 4.1 2.7 7.8 6.5 8.9 3.8-1.1 6.5-4.8 6.5-8.9V6L12 3.5Z" />
          <path d="m9.5 12 1.7 1.7 3.3-3.6" />
        </svg>
      );
    case "spark":
      return (
        <svg {...shared}>
          <path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3Z" />
          <path d="m18.5 15.5.8 1.8 1.7.7-1.7.8-.8 1.7-.7-1.7-1.8-.8 1.8-.7.7-1.8Z" />
          <path d="m5.5 14 .9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9.9-2Z" />
        </svg>
      );
    case "clock":
      return (
        <svg {...shared}>
          <path d="M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18Z" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...shared}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...shared}>
          <path d="M7 3.5v3" />
          <path d="M17 3.5v3" />
          <path d="M4.5 8.5h15" />
          <path d="M6.5 5.5h11A2.5 2.5 0 0 1 20 8v9.5A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5V8A2.5 2.5 0 0 1 6.5 5.5Z" />
          <path d="M8 12h3" />
          <path d="M13 12h3" />
          <path d="M8 15.5h3" />
        </svg>
      );
    case "bell":
      return (
        <svg {...shared}>
          <path d="M6.5 9.5a5.5 5.5 0 1 1 11 0v3.2c0 .8.3 1.5.8 2.1l.7.8H5l.7-.8c.5-.6.8-1.3.8-2.1V9.5Z" />
          <path d="M10 18a2 2 0 0 0 4 0" />
        </svg>
      );
    case "team":
      return (
        <svg {...shared}>
          <path d="M8 12.2a2.7 2.7 0 1 0 0-5.4a2.7 2.7 0 0 0 0 5.4Z" />
          <path d="M16.5 11.2a2.2 2.2 0 1 0 0-4.4a2.2 2.2 0 0 0 0 4.4Z" />
          <path d="M4.5 19v-.9a3.6 3.6 0 0 1 3.6-3.6h.1a3.6 3.6 0 0 1 3.6 3.6v.9" />
          <path d="M13.5 19v-.5a2.9 2.9 0 0 1 2.9-2.9h.1a2.9 2.9 0 0 1 2.9 2.9v.5" />
        </svg>
      );
    case "document":
      return (
        <svg {...shared}>
          <path d="M8 3.5h6l4 4v11A2.5 2.5 0 0 1 15.5 21h-7A2.5 2.5 0 0 1 6 18.5v-12A3 3 0 0 1 8 3.5Z" />
          <path d="M14 3.5v4h4" />
          <path d="M9 12h6" />
          <path d="M9 15.5h6" />
        </svg>
      );
  }
}