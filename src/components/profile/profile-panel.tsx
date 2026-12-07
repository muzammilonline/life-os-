import { ArrowUpRight, MapPin } from "lucide-react";
import Image from "next/image";

import { SocialIcon } from "@/components/profile/social-icon";
import { Tilt } from "@/components/motion/tilt";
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
    <Tilt max={2.5}>
      <div className="overflow-hidden glass" data-reveal>
        {/* Banner: the 3D now lives in the page-wide ambient background */}
        <div
          aria-hidden
          className="relative h-28 border-b border-border bg-[radial-gradient(circle_at_50%_55%,rgb(79_70_229/0.10),transparent_60%),linear-gradient(180deg,#f8fafc,#eef2ff)] sm:h-32 dark:bg-[radial-gradient(circle_at_50%_55%,rgb(129_140_248/0.16),transparent_60%),linear-gradient(180deg,#111827,#1e1b4b)]"
        ></div>

        <div className="-mt-12 px-5 pb-6 sm:px-6">
          <div className="relative size-24 overflow-hidden rounded-full border-4 border-white bg-surface-strong shadow-md ring-1 ring-border dark:border-card">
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
          <p className="mt-1 text-base font-medium text-accent sm:text-sm">
            {profile.role}
          </p>
          {profile.location ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
              <MapPin aria-hidden className="size-3.5" strokeWidth={1.5} />
              {profile.location}
            </p>
          ) : null}

          <p className="mt-4 text-[15px] leading-relaxed text-foreground/85 sm:text-sm">
            {profile.bio}
          </p>

          {profile.skills.length > 0 ? (
            <div className="mt-6">
              <h2 className="eyebrow">Skills</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-[13px] font-medium text-foreground/90 sm:text-xs"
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
                      className="group -mx-2 flex items-baseline justify-between gap-3 rounded-lg px-2 py-2 text-[15px] transition-colors hover:bg-surface sm:py-1.5 sm:text-sm"
                    >
                      <span className="transition-colors group-hover:text-accent">
                        {post.title}
                      </span>
                      <span className="shrink-0 text-[13px] text-muted sm:text-xs">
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
                    className="group flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-[13px] font-medium transition-colors hover:border-border-strong hover:text-accent sm:py-1.5 sm:text-xs"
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
    </Tilt>
  );
}
