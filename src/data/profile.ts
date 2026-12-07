/**
 * Your public profile: the left panel of the home page and the site metadata.
 * Edit this file by hand; nothing else needs to change. See README.md
 * ("Editing your profile").
 */

export type SocialIcon = "github" | "linkedin" | "x" | "mail" | "globe";

export type Avatar =
  /** A file in /public, e.g. "/avatar.jpg". */
  | { kind: "local"; src: string }
  /** An Unsplash photo id (the part after `photo-`). */
  | { kind: "unsplash"; id: string }
  /** No photo: the panel shows your initials. */
  | null;

export type Profile = {
  name: string;
  role: string;
  location?: string;
  bio: string;
  avatar: Avatar;
  skills: string[];
  socials: { label: string; href: string; icon: SocialIcon }[];
  /** Short blog/notes list shown under the bio. Leave empty to hide. */
  posts: { title: string; href: string; date: string }[];
};

export const profile: Profile = {
  name: "Ali Musallam Aldhaheri",
  role: "IT Engineer",
  location: "UAE",
  bio: "IT Support & Infrastructure Specialist experienced in enterprise switching, routing, server-side administration, and data center operations. I keep critical systems resilient, secure, and running smoothly.",
  avatar: null,
  skills: [
    "IT Support",
    "Switching",
    "Routing",
    "Server Management",
    "Data Center",
    "MCSE",
    "CCNA",
    "CyberSecurity",
    "EHS",
    "Web development",
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/", icon: "linkedin" },
    { label: "Email", href: "mailto:hello@example.com", icon: "mail" },
  ],
  posts: [],
};
