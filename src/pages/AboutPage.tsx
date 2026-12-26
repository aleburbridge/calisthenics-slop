import confetti from 'canvas-confetti';

const COLORS = ['#15C5CE', '#47CFD6', '#FF8156', '#FFC62B', '#FFFFFF'];

function testConfetti() {
  const base = { disableForReducedMotion: true, colors: COLORS, startVelocity: 65, gravity: 0.85, scalar: 1.1, ticks: 320 };
  const left  = { ...base, angle:  65, spread: 58, particleCount: 130, origin: { x: 0, y: 0.72 } };
  const right = { ...base, angle: 115, spread: 58, particleCount: 130, origin: { x: 1, y: 0.72 } };
  const rain  = { disableForReducedMotion: true, colors: COLORS, particleCount: 80, spread: 120, origin: { x: 0.5, y: -0.05 }, startVelocity: 18, gravity: 0.55, scalar: 0.95, ticks: 420 };

  confetti(left);  confetti(right);
  setTimeout(() => { confetti(left); confetti(right); }, 450);
  setTimeout(() => confetti(rain), 750);
  setTimeout(() => { confetti(left); confetti(right); }, 1100);
  setTimeout(() => confetti(rain), 1450);
}

export function AboutPage() {
  return (
    <div className="page">
      <div className="page-inner">
        <h1 className="page-title">About Calisthenics Slop</h1>
        <div className="card detail-card">
          <p>Track workouts and advance through bodyweight exercise progressions based on Paul Wade’s <cite>Convict Conditioning</cite>.</p>
          <p>Most exercise photos come from <cite>Convict Conditioning</cite> (Dragon Door Publications).
            Other photos come from{' '}
            <a className="text-link" href="https://tarzanweb.jp/post-202319">Tarzan</a> (half squat),{' '}
            <a className="text-link" href="https://shrewdies.com/blog/gregoriovd/como-hacer-tu-primer-pistol-squat-how-to-achieve-our-first-pistol-squat-esp-eng">@gregoriovd</a> (full squat),{' '}
            <a className="text-link" href="https://westendphysio.com/weekly-exercises/core-strength-dead-bug/">West End Physiotherapy</a> (Dead Bugs) and{' '}
            <a className="text-link" href="https://www.theptdc.com/articles/5-steps-dealing-anterior-pelvic-tilt">The PTDC</a> (Posterior Tilt Plank).
          </p>
        </div>
        <section className="card detail-card">
          <h2 className="section-heading">Changelog</h2>
          <ul>
            <li>
              <time dateTime="2026-12-25">December 25, 2026</time>. Last workout on the home page shows your
              previous workout day’s sets, reps and hold times. Select an exercise name to open it.
            </li>
            <li>
              <time dateTime="2026-12-25">December 25, 2026</time>. Workout days now start at 3 a.m. local time.
              Sets logged between midnight and 3 a.m. count toward the previous day’s history and streak.
            </li>
            <li>
              <time dateTime="2026-12-22">December 22, 2026</time>. Replaced the generated images for both
              wall-supported squats, Dead Bugs and Posterior Tilt Plank with unedited photos and updated their captions.
            </li>
            <li>
              <time dateTime="2026-12-22">December 22, 2026</time>. All exercises now show images and matching
              instructions directly on the page, including both wall-supported squats, Dead Bugs and Posterior Tilt Plank.
            </li>
            <li>
              <time dateTime="2026-12-22">December 22, 2026</time>. Recent sessions and the workout history calendar
              now group each day’s sets by rep count or hold duration. Exercise descriptions and goals appear
              directly on the page.
            </li>
            <li>
              <time dateTime="2026-12-18">December 18, 2026</time>. Unlocked and completed steps now share the
              current step’s blue highlight.
            </li>
            <li>
              <time dateTime="2026-12-18">December 18, 2026</time>. Progress refreshes when you return to the app.
              If it can’t load, you can retry without seeing earned steps marked as locked.
            </li>
            <li>
              <time dateTime="2026-12-14">December 14, 2026</time>. Only the six main exercise series count toward
              workout streaks. For Alex workouts still appear in your history and weekly set total.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. The leaderboard now matches the Training cards and
              shows how many beginner standards you’ve met across the six exercise series.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Moved the leaderboard and suggested workout to the
              bottom of the home page, added section dividers, and removed the leaderboard’s progress dots.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Profile settings now has one button to reset progress
              for all exercises. The reset requires confirmation and clears workout history.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Added current workout streaks to the leaderboard
              and a prompt to set a username for accounts that haven’t joined yet. Simplified the home page and streak display.
              Added a link back to Home from each exercise’s page.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Added the app version to the sidebar and gave
              workout program changes their own section on this page.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Restored the leaderboard. Set a username in
              Profile settings to appear in the rankings.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Moved the app to its own GitHub repository and
              deployment. The app still lives at stuffbyalex.net/calisthenics-slop.
            </li>
          </ul>
        </section>
        <section className="card detail-card">
          <h2 className="section-heading">Program changes</h2>
          <ul>
            <li>
              <time dateTime="2026-12-25">December 25, 2026</time>. Daily set goals and the Fix APT rotation
              now reset at 3 a.m. local time. Sets on either side of midnight can count toward the same goal.
            </li>
            <li>
              <time dateTime="2026-12-18">December 18, 2026</time>. Meeting a beginner standard out of order unlocks
              just that exercise and adds one point. Past practice logs count too. Your current step stays the same.
            </li>
            <li>
              <time dateTime="2026-12-14">December 14, 2026</time>. The new goal for Dead Bugs is 1 more rep than your last set.
              Posterior Tilt Plank adds 5 seconds to your last hold.
            </li>
            <li>
              <time dateTime="2026-12-13">December 13, 2026</time>. Removed Shoulderstand Squats so the series starts
              with Jackknife Squats. Replaced Uneven Squats with Half Wall-Supported One-Leg Squats at step 6 and
              added Wall-Supported Full One-Leg Squats at step 7.
            </li>
          </ul>
        </section>
        <button className="about-art" onClick={testConfetti} aria-label="Play confetti">
          <img src={import.meta.env.BASE_URL + 'images/corner/toji.png'} alt="" />
        </button>
      </div>
    </div>
  );
}
