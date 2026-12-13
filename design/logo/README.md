# distroboxd logo

`logo.svg` is the master mark. `logo-1024.png` is a 1024×1024 render of it. `mark.svg` is its three circles without the rounded square, as in the site header.

It was picked in #10 from candidates made by Claude Opus 5.5 and GPT 6.3 Astra (this is GPT 6.3 Astra's "Tux").

The app icons in `src/app/` and the email logo are made from them:

| File                     | What it is                                                          |
| ------------------------ | ------------------------------------------------------------------- |
| `src/app/favicon.ico`    | 16, 32 and 48 px renders                                            |
| `src/app/icon.svg`       | Copy of `logo.svg`, for browsers that use SVG icons                 |
| `src/app/apple-icon.png` | 180 px render on a full-bleed square (iOS applies its own rounding) |
| `src/lib/email-logo.ts`  | 84 px tall PNG of `mark.svg`, base64, attached inline to emails     |

To rebuild them after changing `logo.svg` or `mark.svg` (needs `rsvg-convert` and ImageMagick):

```bash
cp design/logo/logo.svg src/app/icon.svg
rsvg-convert -w 1024 -h 1024 design/logo/logo.svg -o design/logo/logo-1024.png
rsvg-convert -w 180 -h 180 -b '#202830' design/logo/logo.svg -o src/app/apple-icon.png
printf '// Generated from design/logo/mark.svg; see design/logo/README.md. Do not edit.\n// The three-ring mark as a 226 × 84 PNG, sent inline with each email.\nexport const emailLogoPng =\n  "%s";\n' \
  "$(rsvg-convert -h 84 design/logo/mark.svg | magick - -strip png:- | base64 -w0)" > src/lib/email-logo.ts
for s in 16 32 48; do rsvg-convert -w $s -h $s design/logo/logo.svg -o /tmp/fav-$s.png; done
magick /tmp/fav-16.png /tmp/fav-32.png /tmp/fav-48.png src/app/favicon.ico
```
