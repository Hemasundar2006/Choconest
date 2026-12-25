import React, { useLayoutEffect, useRef, useState } from "react";
import { names } from "./catalog";
const stops = [
  ["The entrance", "Step inside", "Enter boutique", 1],
  ["The boutique", "Discover the collection", "Explore gifts", 2],
  ...names.map((name, i) => [
    "Collection · " + String(i + 1).padStart(2, "0"),
    name,
    "View product",
    [3, 3, 4, 4, 3, 3, 4, 4][i],
  ]),
  ["Special offers", "The menu", "Shop all chocolates", 2],
  ["Customisation", "Your box, your way", "Build your box", 6],
];
const end = stops.length - 1;
export default function Walk({ shop, detail }) {
  const root = useRef(null),
    stage = useRef(null),
    canvas = useRef(null);
  const [step, setStep] = useState(0),
    [ready, setReady] = useState(false);
  const distance = () => root.current.offsetHeight - stage.current.offsetHeight;
  function go(i) {
    if (i > end) return document.getElementById("build").scrollIntoView();
    const top =
      root.current.getBoundingClientRect().top +
      scrollY -
      document.querySelector("header").offsetHeight;
    window.scrollTo({
      top: top + (distance() * i) / end,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  useLayoutEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0,
      pos,
      room,
      dead = false,
      velocity = 0,
      last = 0;
    function draw(now) {
      raf = 0;
      const t = Math.max(
        0,
        Math.min(
          end,
          ((document.querySelector("header").offsetHeight -
            root.current.getBoundingClientRect().top) *
            end) /
            distance(),
        ),
      );
      const dt = Math.min(40, now - last);
      last = now;
      if (
        pos === undefined ||
        reduced.matches ||
        (Math.abs(t - pos) < 0.0003 && Math.abs(velocity) < 0.00001)
      ) {
        pos = t;
        velocity = 0;
      } else {
        const rate = 0.013,
          delta = pos - t,
          decay = Math.exp(-rate * dt);
        const impulse = (velocity + rate * delta) * dt;
        pos = Math.min(end, Math.max(0, t + (delta + impulse) * decay));
        velocity = (velocity - rate * impulse) * decay;
      }
      room?.render(reduced.matches ? Math.round(pos) : pos);
      setStep(Math.round(pos));
      if (pos !== t) request();
    }
    function request() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    request();
    import("./boutique")
      .then(async ({ boutique }) => {
        if (dead) return;
        room = await boutique(canvas.current);
        if (dead) {
          room.dispose();
          return;
        }
        room.render(pos || 0);
        setReady(true);
        request();
      })
      .catch((err) => {
        console.warn("Using accessible gallery", err);
        room?.dispose();
        room = null;
      });
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      dead = true;
      room?.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);
  const [label, title, action, pic] = stops[step];
  return (
    <div ref={root} className="walk">
      <div className="stage" ref={stage}>
        <canvas ref={canvas} aria-label="Choco Nest 3D boutique" />
        {!ready && (
          <img
            className="fallback"
            alt={title}
            src={"boutique" + pic + ".webp"}
          />
        )}
        <div className="shade" />
        <div className="rail">
          {stops.map(([, name], i) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <div className="walkinfo" key={step}>
          <div className="chapter">
            {String(step + 1).padStart(2, "0")} &nbsp; / &nbsp; {stops.length}{" "}
            &nbsp; ─── &nbsp; {label}
          </div>
          <h1>{title}</h1>
          <div className="actions">
            <button
              onClick={() =>
                step === 10
                  ? shop()
                  : step >= 2 && step < 10
                    ? detail(step - 2)
                    : go(step + 1)
              }
            >
              {action} &nbsp; ↗
            </button>
            {step === 10 ? (
              <button onClick={() => go(11)}>Customise ↓</button>
            ) : step === 11 ? (
              <button onClick={() => go(0)}>Start again ↑</button>
            ) : (
              <button onClick={() => go(10)}>Skip to menu</button>
            )}
          </div>
        </div>
        <div className="walknav">
          <button
            disabled={!step}
            aria-label="Previous stop"
            onClick={() => go(step - 1)}
          >
            ↑
          </button>
          <span>Scroll to explore</span>
          <button aria-label="Next stop" onClick={() => go(step + 1)}>
            ↓
          </button>
        </div>
      </div>
    </div>
  );
}
