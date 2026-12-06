import { wallColumns } from "@/lib/distros";
import { Poster } from "./poster";

const COLUMNS = 8;
const PER_COLUMN = 7;
const DURATIONS = [96, 120, 84, 132, 104, 90, 126, 110];

/** The hero backdrop: tilted columns of distro posters drifting past each other. */
export function PosterWall() {
  const columns = wallColumns(COLUMNS, PER_COLUMN);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [perspective:1800px]">
        <div className="absolute top-1/2 left-1/2 grid w-[1700px] [transform:translate(-50%,-50%)_rotateX(24deg)_rotateZ(-14deg)] grid-cols-8 gap-4 sm:w-[2000px] sm:gap-5">
          {columns.map((column, i) => (
            <div key={i} className={i % 2 ? "pt-40" : ""}>
              <div
                className="wall-track flex flex-col *:mb-4 sm:*:mb-5"
                data-direction={i % 2 ? "down" : "up"}
                style={{ ["--wall-duration" as string]: `${DURATIONS[i]}s` }}
              >
                {/* Rendered twice (margins, not gap) so the -50% loop lands exactly on a seam. */}
                {[...column, ...column].map((distro, j) => (
                  <Poster key={j} distro={distro} className="opacity-50 saturate-[0.8]" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
