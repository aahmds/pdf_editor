// Icônes SVG au trait (24×24), utilisées par la nouvelle interface à la
// place des emojis. Chaque icône est un ou plusieurs tracés `d`.
const PATHS = {
  select: 'M5 3l14 7-6 2-2 6z',
  text: 'M5 6V4h14v2M12 4v16M9 20h6',
  highlight: 'M9 11l-4 4v4h4l4-4M14 4l6 6-7 7-6-6z',
  draw: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5',
  check: 'M5 12l5 5 9-10',
  signature: 'M3 17c3 0 4-8 7-8s1 8 4 8 3-4 5-4M3 21h18',
  stamp: 'M9 4h6v6l3 3v3H6v-3l3-3zM5 20h14',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  formText: 'M3 7h18v10H3zM7 10v4',
  formCheckbox: 'M4 4h16v16H4zM8 12l3 3 5-6',
  formDropdown: 'M3 7h18v10H3zM15 11l2 2 2-2',
  redact: 'M4 6h16v5H4zM4 15h10',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg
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
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
