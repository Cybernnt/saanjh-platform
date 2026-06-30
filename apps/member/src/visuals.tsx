import type { CSSProperties } from "react";

type VisualPreset = {
  avatarPosition: string;
  portraitPosition: string;
  src: string;
  tilePositions: string[];
};

const FEMALE_PRESET = {
  avatarPosition: "center 26%",
  portraitPosition: "center 28%",
  src: "/images/verified-member.png",
  tilePositions: ["center 24%", "62% 34%", "center 72%"],
} satisfies VisualPreset;

const MALE_PRESET = {
  avatarPosition: "center 18%",
  portraitPosition: "center 18%",
  src: "/images/curated-member.png",
  tilePositions: ["center 18%", "60% 24%", "center 65%"],
} satisfies VisualPreset;

const SCENE_PRESETS: Record<"hero" | "couple", string> = {
  couple: "/images/couple-scene.png",
  hero: "/images/hero-scene.png",
};

const visualPresets: Record<string, VisualPreset> = {
  aanya: FEMALE_PRESET,
  arjun: MALE_PRESET,
  meera: FEMALE_PRESET,
  megha: {
    ...FEMALE_PRESET,
    avatarPosition: "58% 26%",
    portraitPosition: "58% 24%",
    tilePositions: ["58% 20%", "40% 36%", "60% 72%"],
  },
  neha: {
    ...FEMALE_PRESET,
    avatarPosition: "40% 30%",
    portraitPosition: "42% 25%",
    tilePositions: ["40% 22%", "62% 28%", "42% 70%"],
  },
  "new-member": FEMALE_PRESET,
  rakesh: {
    ...MALE_PRESET,
    avatarPosition: "46% 20%",
    portraitPosition: "46% 20%",
    tilePositions: ["44% 18%", "66% 28%", "40% 68%"],
  },
  riya: {
    ...FEMALE_PRESET,
    avatarPosition: "52% 22%",
    portraitPosition: "52% 20%",
    tilePositions: ["48% 18%", "70% 28%", "46% 68%"],
  },
  rohan: MALE_PRESET,
  vikram: {
    ...MALE_PRESET,
    avatarPosition: "58% 16%",
    portraitPosition: "58% 16%",
    tilePositions: ["58% 16%", "48% 30%", "58% 66%"],
  },
};

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 64 64"
      fill="none"
    >
      <path
        d="M32 8c4.4 8.8 4.4 15.2 0 24-4.4-8.8-4.4-15.2 0-24Z"
        fill="currentColor"
      />
      <path
        d="M32 56c-4.4-8.8-4.4-15.2 0-24 4.4 8.8 4.4 15.2 0 24Z"
        fill="currentColor"
      />
      <path
        d="M8 32c8.8-4.4 15.2-4.4 24 0-8.8 4.4-15.2 4.4-24 0Z"
        fill="currentColor"
      />
      <path
        d="M56 32c-8.8 4.4-15.2 4.4-24 0 8.8-4.4 15.2-4.4 24 0Z"
        fill="currentColor"
      />
      <path
        d="M17 17c8.1.9 13.1 3.7 18 10-8.1-.9-13.1-3.7-18-10Z"
        fill="currentColor"
      />
      <path
        d="M47 47c-8.1-.9-13.1-3.7-18-10 8.1.9 13.1 3.7 18 10Z"
        fill="currentColor"
      />
      <path
        d="M47 17c-.9 8.1-3.7 13.1-10 18 .9-8.1 3.7-13.1 10-18Z"
        fill="currentColor"
      />
      <path
        d="M17 47c.9-8.1 3.7-13.1 10-18-.9 8.1-3.7 13.1-10 18Z"
        fill="currentColor"
      />
      <circle cx="32" cy="32" r="4.5" fill="currentColor" />
    </svg>
  );
}

export function PhotoAvatar({
  alt,
  className,
  visualKey,
}: {
  alt: string;
  className?: string;
  visualKey: string;
}) {
  const preset = getVisualPreset(visualKey);

  return (
    <span
      aria-label={alt}
      className={className}
      role="img"
      style={buildBackgroundStyle(preset.src, preset.avatarPosition)}
    />
  );
}

export function PortraitPanel({
  className,
  visualKey,
}: {
  className?: string;
  visualKey: string;
}) {
  const preset = getVisualPreset(visualKey);

  return (
    <div
      aria-hidden="true"
      className={className}
      style={buildBackgroundStyle(preset.src, preset.portraitPosition)}
    />
  );
}

export function DetailPhotoGrid({ visualKey }: { visualKey: string }) {
  const preset = getVisualPreset(visualKey);

  return (
    <div className="detail-photo-grid">
      <div
        className="detail-photo detail-photo-main"
        style={buildBackgroundStyle(preset.src, preset.portraitPosition)}
      />
      <div
        className="detail-photo"
        style={buildBackgroundStyle(preset.src, preset.tilePositions[0])}
      />
      <div
        className="detail-photo"
        style={buildBackgroundStyle(preset.src, preset.tilePositions[1])}
      />
      <div
        className="detail-photo"
        style={buildBackgroundStyle(preset.src, preset.tilePositions[2])}
      />
      <div
        className="detail-photo detail-photo-scene"
        style={buildBackgroundStyle(SCENE_PRESETS.hero, "center")}
      />
      <div
        className="detail-photo detail-photo-scene"
        style={buildBackgroundStyle(SCENE_PRESETS.couple, "center")}
      />
    </div>
  );
}

export function ScenicCard({
  className,
  variant,
}: {
  className?: string;
  variant: "hero" | "couple";
}) {
  return (
    <div
      aria-hidden="true"
      className={className}
      style={buildBackgroundStyle(SCENE_PRESETS[variant], "center")}
    />
  );
}

function getVisualPreset(visualKey: string) {
  return visualPresets[visualKey] ?? visualPresets["new-member"];
}

function buildBackgroundStyle(src: string, backgroundPosition: string): CSSProperties {
  return {
    backgroundImage: `linear-gradient(180deg, rgba(14, 24, 29, 0.04), rgba(14, 24, 29, 0.18)), url(${src})`,
    backgroundPosition,
    backgroundSize: "cover",
  };
}
