import { useEffect, useState, useRef } from "react";
import "./App.css";
import { upgrades } from "./upgradeList";

const doorImg = "./door.png";
const door2Img = "./door2.png";
const jumpscareImg = "./jumpscare.png";
const KNOCK_SOUND = "./knock.ogg";
const AMBIENCE_SOUND = "./ambience.ogg";
const YELL_SOUND = "./yell.ogg";

export default function App() {
  const [brains, setBrains] = useState(0);
  const [cps, setCps] = useState(0);
  const [door, doorEnable] = useState(true);
  const [maxHp, setMaxHp] = useState(100);
  const [hp, setHp] = useState(100);
  const [jumpscares, setJumpscares] = useState(0);
  const [dead, setDead] = useState(false);
  const [isCursedDoor, setIsCursedDoor] = useState(false);
  const [showJumpscare, setShowJumpscare] = useState(false);
  const [costs, setCosts] = useState(
    Object.fromEntries(upgrades.map((u) => [u.id, u.baseCost]))
  );

  const knockRef = useRef(null);
  const ambienceRef = useRef(null);
  const yellRef = useRef(null);
  const jumpscareRef = useRef(null);

  function safePlay(audio, { randomPitch = false } = {}) {
    if (!audio) return;

    audio.currentTime = 0;

    if (randomPitch) {
      audio.playbackRate = 0.9 + Math.random() * 0.2;
    } else {
      audio.playbackRate = 1;
    }

    audio.play().catch(() => {});
  }

  useEffect(() => {
    knockRef.current = new Audio(KNOCK_SOUND);
    yellRef.current = new Audio(YELL_SOUND);
    ambienceRef.current = new Audio(AMBIENCE_SOUND);
    ambienceRef.current.loop = true;
    ambienceRef.current.volume = 0.5;
  }, []);

  function ensureAmbience() {
    if (!ambienceRef.current) return;
    if (ambienceRef.current.paused) {
      ambienceRef.current.play().catch(() => {});
    }
  }

  function triggerDeath() {
    setDead(true);
    if (ambienceRef.current) {
      ambienceRef.current.pause();
      ambienceRef.current.currentTime = 0;
    }
  }

  function resetGame() {
    setBrains(0);
    setCps(0);
    setMaxHp(100);
    setHp(100);
    setJumpscares(0);
    setDead(false);
    setIsCursedDoor(false);
    setShowJumpscare(false);

    setCosts(
      Object.fromEntries(upgrades.map((u) => [u.id, u.baseCost]))
    );

    if (ambienceRef.current) {
      ambienceRef.current.currentTime = 0;
      ambienceRef.current.play().catch(() => {});
    }
  }

  function knockDoor() {
    if (!door || dead) return;
    ensureAmbience();

    const nextHp = hp - 1;
    setHp(nextHp);

    if (nextHp <= 0) {
      triggerDeath();
      return;
    }

    if (isCursedDoor) {
      if (ambienceRef.current) {
        ambienceRef.current.pause();
        ambienceRef.current.currentTime = 0;
      }

      const newMaxHp = Math.max(0, maxHp - 2);
      const newJumpscares = jumpscares + 1;

      setMaxHp(newMaxHp);
      setHp(Math.min(nextHp, newMaxHp));
      setJumpscares(newJumpscares);

      if (newMaxHp <= 0 || newJumpscares >= 50) {
        triggerDeath();
      }

      doorEnable(false);
      setShowJumpscare(true);
      setBrains(0);
      setIsCursedDoor(false);
      safePlay(yellRef.current);

      setTimeout(() => {
        if (jumpscareRef.current) {
          jumpscareRef.current.style.opacity = "0";
        }
      }, 500);

      setTimeout(() => {
        setShowJumpscare(false);
        setIsCursedDoor(false);
        doorEnable(true);

        if (jumpscareRef.current) {
          jumpscareRef.current.style.opacity = "1";
        }

        if (!dead && ambienceRef.current) {
          ambienceRef.current.currentTime = 0;
          ambienceRef.current.play().catch(() => {});
        }
      }, 900);

      return;
    }

    safePlay(knockRef.current, { randomPitch: true });
    setBrains((prev) => prev + (1 + cps));

    if (Math.random() < 0.095) {
      setIsCursedDoor(true);

      const duration = 2500 + Math.random() * 3000;

      setTimeout(() => {
        setIsCursedDoor(false);
      }, duration);
    }
  }

  function buyUpgrade(upgrade) {
    if (brains >= costs[upgrade.id] && !dead) {
      setBrains((prev) => prev - costs[upgrade.id]);
      setCps((prev) => prev + upgrade.cps);
      setHp(maxHp);
      setCosts((prev) => ({
        ...prev,
        [upgrade.id]: Math.floor(
          prev[upgrade.id] * upgrade.costMultiplier
        ),
      }));
    }
  }

  return (
    <>
      <div className="container">
        <div className="leftPanel">
          <p className="stats">
            Splinters: {brains} | Power: {cps + 1}
          </p>

          <div className="doorContainer">
            <img
              src={isCursedDoor ? door2Img : doorImg}
              alt="knock"
              className="door"
              onClick={knockDoor}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
            />
          </div>
        </div>

        <div className="shop">
          {upgrades.map((u) => {
            const unlocked = cps >= u.unlockAt;

            return (
              <button
                key={u.id}
                onClick={() => buyUpgrade(u)}
                disabled={!unlocked}
              >
                {u.name} (+{u.cps} power) — {costs[u.id]}
              </button>
            );
          })}
        </div>

        <div className="healthSection">
          <div className="healthWrapper">
            <div className="sanityLabel">sanity</div>

            <div className="healthBarOuter">
              <div
                className="healthBarInner"
                style={{
                  height: `${(hp / Math.max(maxHp, 1)) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {showJumpscare && (
        <div ref={jumpscareRef} className="jumpscare">
          <img src={jumpscareImg} alt="jumpscare" />
        </div>
      )}

      {dead && (
        <div className="deathScreen">
          <div className="deathContent">
            <h1>silence is nice</h1>

            <button onClick={resetGame}>
              Try Again?
            </button>
          </div>
        </div>
      )}
    </>
  );
}