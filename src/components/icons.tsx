import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** The seated-Tux mark, inlined so it inherits sizing and needs no request. */
export function LogoMark(props: IconProps) {
  return (
    <svg viewBox="0 0 500 500" aria-hidden="true" {...props}>
      <circle cx="250" cy="250" r="250" fill="#202830" />
      <circle cx="131" cy="250" r="70" fill="#ff8000" />
      <circle cx="369" cy="250" r="70" fill="#40bcf4" />
      <path
        fill="#10161b"
        d="M250 174C223 174 217 196 216 221C215 240 194 254 183 274Q174 294 188 290L206 279C201 302 218 319 250 319S299 302 294 279L312 290Q326 294 317 274C306 254 285 240 284 221C283 196 277 174 250 174Z"
      />
      <g fill="#fff">
        <ellipse cx="240" cy="211" rx="9" ry="13" />
        <ellipse cx="260" cy="211" rx="9" ry="13" />
        <path d="M250 231C233 231 214 259 214 282C214 302 229 310 250 310S286 302 286 282C286 259 267 231 250 231Z" />
      </g>
      <g fill="#10161b">
        <ellipse cx="243" cy="214" rx="3.5" ry="5" />
        <ellipse cx="257" cy="214" rx="3.5" ry="5" />
      </g>
      <g fill="#ff8000">
        <path d="M234 223Q248 211 266 223Q262 231 250 236Q238 231 234 223Z" />
        <path d="M202 314Q201 304 210 301Q214 291 222 298L241 310Q248 319 235 322Q221 325 202 319Z" />
        <path d="M298 314Q299 304 290 301Q286 291 278 298L259 310Q252 319 265 322Q279 325 298 319Z" />
      </g>
    </svg>
  );
}

export function GitHubIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.82 1.19 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8 14.2 6.9 13.2C3 9.7.5 7.4.5 4.6.5 2.3 2.3.6 4.5.6c1.3 0 2.5.6 3.5 1.6C9 1.2 10.2.6 11.5.6c2.2 0 4 1.7 4 4 0 2.8-2.5 5.1-6.4 8.6L8 14.2Z" />
    </svg>
  );
}

/** Two arrows chasing each other: the distro was installed again. */
export function RehopIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M2.5 7A5.5 5.5 0 0 1 12.4 4M13.5 9A5.5 5.5 0 0 1 3.6 12" />
      <path d="M12.8 1.4v2.9H9.9M3.2 14.6v-2.9h2.9" />
    </svg>
  );
}

export function ReviewIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M2.5 4h11M2.5 8h11M2.5 12h7" />
    </svg>
  );
}

export function EyeIcon({ open, ...props }: IconProps & { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M1.8 10S4.8 4.2 10 4.2 18.2 10 18.2 10 15.2 15.8 10 15.8 1.8 10 1.8 10Z" />
      <circle cx="10" cy="10" r="2.6" />
      {!open && <path d="M3 17 17 3" />}
    </svg>
  );
}
