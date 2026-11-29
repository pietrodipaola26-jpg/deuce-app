import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { colors } from "@/constants/theme";

/**
 * THE ICON SET, copied from the website
 * (Deuce-repo/src/components/brand/icons.tsx): 24px box, 1.7 stroke, round caps
 * and joins. Change the website's first, then this. Every icon sits beside real
 * text; none is ever the only label for a control.
 */
export type IconProps = { size?: number; color?: string };

function Icon({ size = 20, color = colors.ink, children }: IconProps & { children: ReactNode }) {
  return (
    <Svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      fill="none"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

/** A tennis ball: the circle and the two seams that make it unmistakable. */
export function TennisIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M4.5 6.2c3.6 2 5.4 5.1 5.3 9.6M19.5 6.2c-3.6 2-5.4 5.1-5.3 9.6" />
    </Icon>
  );
}

/** A padel racquet: the solid teardrop head, its perforations, and the grip. */
export function PadelIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M12 2.6c4.2 0 7.2 3 7.2 7 0 3.9-3 6.9-7.2 6.9s-7.2-3-7.2-6.9c0-4 3-7 7.2-7Z" />
      <Path d="M12 16.5v4.9M10.2 21.4h3.6" />
      <Circle cx="9.7" cy="8.4" r=".9" fill="currentColor" stroke="none" />
      <Circle cx="14.3" cy="8.4" r=".9" fill="currentColor" stroke="none" />
      <Circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M12 21.5s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <Circle cx="12" cy="10.3" r="2.6" />
    </Icon>
  );
}

export function EuroIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M16.5 6.4A6 6 0 0 0 7.2 9a7.6 7.6 0 0 0 0 6 6 6 0 0 0 9.3 2.6" />
      <Path d="M4.8 10.4h7M4.8 13.6h7" />
    </Icon>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="9" cy="8.2" r="3.4" />
      <Path d="M2.8 20.2a6.5 6.5 0 0 1 12.4 0" />
      <Path d="M16.2 5.2a3.4 3.4 0 0 1 0 6.1M17.6 14.4a6.5 6.5 0 0 1 3.6 5.8" />
    </Icon>
  );
}

/** A shield with a tick. Every safety claim on the site carries this. */
export function ShieldIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M12 2.7 4.6 5.6v6c0 4.6 3.1 8.3 7.4 9.7 4.3-1.4 7.4-5.1 7.4-9.7v-6L12 2.7Z" />
      <Path d="M8.9 11.9 11.2 14l4-4.4" />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M4.6 12.6 9.4 17.3 19.4 6.9" />
    </Icon>
  );
}

export function MessageIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M20.5 12.4c0 4-3.8 7.2-8.5 7.2a9.8 9.8 0 0 1-2.9-.43L4 21l1.3-3.7a6.8 6.8 0 0 1-1.8-4.5c0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2Z" />
    </Icon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M4.5 12h14.2M13.2 6.2 19 12l-5.8 5.8" />
    </Icon>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7.2V12l3.2 2" />
    </Icon>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x="3.5" y="5.2" width="17" height="15.3" rx="2" />
      <Path d="M3.5 9.9h17M8.4 3.5v3.4M15.6 3.5v3.4" />
    </Icon>
  );
}

/** Indoor: a roof over a court. Answers "is it cancelled if it rains". */
export function IndoorIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M3.2 10.6 12 3.9l8.8 6.7" />
      <Path d="M5.6 12.6v7.5h12.8v-7.5" />
      <Path d="M5.6 16.4h12.8" />
    </Icon>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="12" cy="12" r="4.1" />
      <Path d="M12 2.6v2.1M12 19.3v2.1M4.4 4.4l1.5 1.5M18.1 18.1l1.5 1.5M2.6 12h2.1M19.3 12h2.1M4.4 19.6l1.5-1.5M18.1 5.9l1.5-1.5" />
    </Icon>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7.6v5M12 15.9v.1" />
    </Icon>
  );
}

/** A handset, for a club's phone. */
export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M5.2 4h3.6l1.8 4.6-2.3 1.4a10.5 10.5 0 0 0 5.7 5.7l1.4-2.3 4.6 1.8v3.6a1.9 1.9 0 0 1-2 1.9A15.5 15.5 0 0 1 3.3 6a1.9 1.9 0 0 1 1.9-2" />
    </Icon>
  );
}

/** A globe, for a club's own site. */
export function GlobeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M3.5 12h17M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17" />
    </Icon>
  );
}

export function StarIcon({ size = 20, color = colors.ink }: IconProps) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill={color}>
      <Path d="m12 3.4 2.62 5.5 5.88.8-4.28 4.2 1.05 5.98L12 17.05l-5.27 2.83 1.05-5.98L3.5 9.7l5.88-.8L12 3.4Z" />
    </Svg>
  );
}

/** Sport glyph by id, so a caller never has to branch on the string. */
export function SportIcon({ sport, ...rest }: IconProps & { sport: "tennis" | "padel" }) {
  return sport === "tennis" ? <TennisIcon {...rest} /> : <PadelIcon {...rest} />;
}
