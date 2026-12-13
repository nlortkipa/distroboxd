# distroboxd logo

`logo.svg` is the master mark. `logo-1024.png` is a 1024×1024 render of it.

It was picked in #10 from candidates made by Claude Opus 5.5 and GPT 6.3 Astra (this is GPT 6.3 Astra's "Tux").

The app icons in `src/app/` and the email logo are made from `logo.svg`:

| File                     | What it is                                                          |
| ------------------------ | ------------------------------------------------------------------- |
| `src/app/favicon.ico`    | 16, 32 and 48 px renders                                            |
| `src/app/icon.svg`       | Copy of `logo.svg`, for browsers that use SVG icons                 |
| `src/app/apple-icon.png` | 180 px render on a full-bleed square (iOS applies its own rounding) |
| `public/email/logo.png`  | 168 px render for emails (Gmail doesn't show SVG), shown at 56 px   |

To rebuild them after changing `logo.svg` (needs `rsvg-convert` and ImageMagick):

```bash
cp design/logo/logo.svg src/app/icon.svg
rsvg-convert -w 1024 -h 1024 design/logo/logo.svg -o design/logo/logo-1024.png
rsvg-convert -w 180 -h 180 -b '#202830' design/logo/logo.svg -o src/app/apple-icon.png
rsvg-convert -w 168 -h 168 design/logo/logo.svg -o public/email/logo.png
for s in 16 32 48; do rsvg-convert -w $s -h $s design/logo/logo.svg -o /tmp/fav-$s.png; done
magick /tmp/fav-16.png /tmp/fav-32.png /tmp/fav-48.png src/app/favicon.ico
```
