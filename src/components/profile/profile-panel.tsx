import { ArrowUpRight, MapPin } from "lucide-react";
import Image from "next/image";

import { SocialIcon } from "@/components/profile/social-icon";
import { HeroOrbLazy } from "@/components/three/hero-orb-lazy";
import { profile, type Avatar } from "@/data/profile";
import { unsplash } from "@/lib/images";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function avatarSrc(avatar: Avatar): string | null {
  if (!avatar) return null;
  return avatar.kind === "local" ? avatar.src : unsplash(avatar.id);
}

export function ProfilePanel() {
  const src = avatarSrc(profile.avatar);

  return (
    <div className="overflow-hidden glass" data-reveal>
      {/* 3D accent over a static gradient fallback */}
      <div className="relative h-44 bg-[radial-gradient(circle_at_50%_60%,rgb(139_124_246/0.35),transparent_65%)]">
        <HeroOrbLazy />
      </div>

      <div className="-mt-12 px-6 pb-6">
        <div className="relative size-24 overflow-hidden rounded-full border-4 border-background bg-surface-strong shadow-xl">
          {src ? (
            <Image
              src={src}
              alt={profile.name}
              fill
              sizes="96px"
              className="object-cover"
              preload
            />
          ) : (
            <span className="grid size-full place-items-center bg-linear-to-br from-accent to-accent-2 text-2xl font-semibold text-white">
              {initials(profile.name)}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {profile.name}
        </h1>
        <p className="mt-1 text-sm font-medium text-accent">{profile.role}</p>
        {profile.location ? (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <MapPin aria-hidden className="size-3.5" strokeWidth={1.5} />
            {profile.location}
          </p>
        ) : null}

        <p className="mt-4 text-sm leading-relaxed text-foreground/80">
          {profile.bio}
        </p>

        {profile.skills.length > 0 ? (
          <div className="mt-6">
            <h2 className="eyebrow">Skills</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-full border border-border bg-surface px-3 py-1 text-xs"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {profile.posts.length > 0 ? (
          <div className="mt-6">
            <h2 className="eyebrow">Writing</h2>
            <ul className="mt-3 space-y-1">
              {profile.posts.map((post) => (
                <li key={post.href}>
                  <a
                    href={post.href}
                    className="group -mx-2 flex items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-surface"
                  >
                    <span className="transition-colors group-hover:text-accent">
                      {post.title}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {post.date}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {profile.socials.length > 0 ? (
          <ul className="mt-6 flex flex-wrap gap-2 border-t border-border pt-6">
            {profile.socials.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  target={
                    social.href.startsWith("mailto:") ? undefined : "_blank"
                  }
                  rel="noreferrer"
                  className="group flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs transition-colors hover:border-border-strong hover:text-accent"
                >
                  <SocialIcon icon={social.icon} />
                  {social.label}
                  <ArrowUpRight
                    aria-hidden
                    className="size-3 opacity-0 transition-opacity group-hover:opacity-100"
                    strokeWidth={1.5}
                  />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
