import { LuArrowUpRight, LuMessageSquareText, LuStar } from "react-icons/lu";

import { type Distro, releaseModelLabels, websiteHost } from "@/lib/distros";
import { coverScene, DistroCover } from "./distro-cover";
import styles from "./distro-details.module.css";

function Stars() {
  return (
    <span className={styles.stars} aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <LuStar key={index} />
      ))}
    </span>
  );
}

export function DistroDetails({ distro }: { distro: Distro }) {
  return (
    <article className={styles.page}>
      <div className={styles.backdrop} aria-hidden="true">
        <span style={{ backgroundPosition: coverScene(distro.slug) }} />
      </div>
      <div className={styles.layout}>
        <div className={styles.poster}>
          <DistroCover slug={distro.slug} logo={distro.logo} />
        </div>
        <header className={styles.header}>
          <h1>{distro.name}</h1>
          <a
            className={styles.website}
            href={distro.website}
            aria-label={`Official website: ${websiteHost(distro.website)}`}
          >
            {websiteHost(distro.website)}
            <LuArrowUpRight aria-hidden="true" />
          </a>
        </header>
        <div className={styles.body}>
          <p className={styles.description}>{distro.description}</p>
          <dl className={styles.facts}>
            <div>
              <dt>Based on</dt>
              <dd>{distro.base}</dd>
            </div>
            <div>
              <dt>Release model</dt>
              <dd>{releaseModelLabels[distro.releaseModel]}</dd>
            </div>
            <div>
              <dt>Desktop environments</dt>
              <dd>
                <ul className={styles.tags}>
                  {distro.desktopEnvironments.map((desktop) => (
                    <li key={desktop}>{desktop}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <section aria-labelledby="ratings" className={styles.ratings}>
          <h2 id="ratings">Ratings</h2>
          <Stars />
          <p className={styles.average}>No ratings yet</p>
          <div className={styles.histogram} aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => (
              <span key={index} />
            ))}
          </div>
          <p className={styles.note}>Ratings and reviews are coming soon.</p>
        </section>
      </div>
      <section aria-labelledby="reviews" className={styles.reviews}>
        <h2 id="reviews">Reviews</h2>
        <div className={styles.empty}>
          <LuMessageSquareText aria-hidden="true" />
          <p>
            <strong>No reviews yet</strong>
            Reviews of {distro.name} will appear here.
          </p>
        </div>
      </section>
    </article>
  );
}
