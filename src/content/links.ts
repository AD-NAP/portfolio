// Where to reach me: About's buttons and the postcard's address lines. (A resume link comes back once there is one
// to point at: a dead button costs more than a missing one.)
export type Link = { label: string; href: string; external: boolean };

export const LINKS: Link[] = [
  { label: "Email", href: "mailto:shafik.adam98@gmail.com", external: false },
  { label: "GitHub", href: "https://github.com/AD-NAP/", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/shafikadam", external: true },
];

/** The attributes for an <a>: a new tab for other sites, so the portfolio stays open. */
export const linkProps = (l: Link) => ({ href: l.href, ...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {}) });
