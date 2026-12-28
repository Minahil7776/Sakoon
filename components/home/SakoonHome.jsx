"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence, MotionConfig } from "framer-motion";
import { Lines, ScrollWords, useSmoothScroll } from "./motion";
import s from "./sakoon.module.css";

// Point these at your real routes.
const BOOK = "/register";
const LOGIN = "/login";

// Sample profiles. Replace with data from your backend.
const PEOPLE = [
  { name: "Dr. Ayesha Khan", focus: "Anxiety and stress", note: "Practical tools for a racing mind.", initials: "AK" },
  { name: "Dr. Bilal Ahmed", focus: "Relationships and family", note: "A fair space for difficult conversations.", initials: "BA" },
  { name: "Dr. Sara Malik", focus: "Grief and low mood", note: "Gentle support, at your pace.", initials: "SM" },
];

const STEPS = [
  { title: "Find your person", text: "Browse psychologists and choose who feels right.", big: "Choose" },
  { title: "Pick your time", text: "Request a slot that fits around your life.", big: "19:30" },
  { title: "Talk, by video or audio", text: "Join from wherever you feel at ease.", big: "Connect" },
];

// Check each promise against how your platform really works before launch.
const TRUST = [
  ["Confidential by intention", "What you share in a session is meant to stay between you and your psychologist."],
  ["Your choice", "You decide who you see, when you meet and whether to use your camera."],
  ["Honest limits", "Your psychologist can explain when the law or your safety may require sharing information."],
];

const Buttons = () => (
  <div className={s.actions}>
    <Link href={BOOK} className={s.btn}>Book a Consultation</Link>
    <a href="#psychologists" className={s.ghost}>Explore Psychologists</a>
  </div>
);

// Original artwork: a calm sunrise over water, in layers that move at different speeds.
function Hero() {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const clip = useTransform(p, [0, 0.75], ["inset(58% 22% 0% 22% round 400px 400px 0px 0px)", "inset(0% 0% 0% 0% round 0px 0px 0px 0px)"]);
  const sun = useTransform(p, [0, 1], [120, -110]);
  const far = useTransform(p, [0, 1], [40, -20]);
  const near = useTransform(p, [0, 1], [90, 0]);
  const fade = useTransform(p, [0, 0.3], [1, 0]);
  const lift = useTransform(p, [0, 0.3], [0, -120]);
  const caption = useTransform(p, [0.7, 0.9], [0, 1]);
  return (
    <section ref={ref} className={`${s.tall} ${s.hero}`}>
      <div className={s.pin}>
        <motion.div className={`${s.heroText} ${s.still}`} style={{ opacity: fade, y: lift }}>
          <Lines as="h1" onLoad lines={["A quieter mind", "starts with a conversation."]} />
          <p>Sakoon connects you with psychologists for private consultations online.</p>
          <Buttons />
        </motion.div>
        <motion.div className={`${s.scene} ${s.still}`} style={{ clipPath: clip }}>
          <motion.svg initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: "easeOut" }} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="1200" height="800" fill="#9FD8CF" />
            <motion.circle className={s.still} style={{ y: sun }} cx="600" cy="420" r="150" fill="#F7F3EA" />
            <motion.path className={s.still} style={{ y: far }} d="M0 470Q250 340 520 460T1200 420V800H0Z" fill="#1F7A73" />
            <motion.g className={s.still} style={{ y: near }}>
              <path d="M0 560Q300 500 620 570T1200 540V900H0Z" fill="#12302E" />
              {[0, 1, 2, 3].map((i) => (
                <ellipse key={i} className={s.ripple} style={{ animationDelay: `${i * -2}s` }} cx="600" cy="670" rx="260" ry="44" fill="none" stroke="#9FD8CF" />
              ))}
            </motion.g>
          </motion.svg>
          <motion.p className={`${s.caption} ${s.still}`} style={{ opacity: caption }}>Sakoon means calm.</motion.p>
        </motion.div>
      </div>
    </section>
  );
}

function How() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(p, "change", (v) => setStep(Math.min(2, Math.floor(v * 3))));
  const rotate = useTransform(p, [0, 1], [-90, 180]);
  return (
    <section ref={ref} id="how" className={`${s.tall} ${s.how}`}>
      <div className={`${s.pin} ${s.split}`}>
        <div>
          <h2>How Sakoon works</h2>
          <ol>
            {STEPS.map((x, i) => (
              <li key={x.title} className={i === step ? s.on : ""}><h3>{x.title}</h3><p>{x.text}</p></li>
            ))}
          </ol>
        </div>
        <div className={s.dial} aria-hidden="true">
          <motion.svg className={s.still} style={{ rotate }} viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="96" fill="none" stroke="#9FD8CF33" />
            <motion.circle cx="100" cy="100" r="96" fill="none" stroke="#9FD8CF" strokeWidth="3" style={{ pathLength: p }} />
          </motion.svg>
          <AnimatePresence mode="wait">
            <motion.b key={step} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.25 }} transition={{ duration: 0.3 }}>
              {STEPS[step].big}
            </motion.b>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function People() {
  const [active, setActive] = useState(0);
  const x = PEOPLE[active];
  return (
    <section id="psychologists" className={s.section}>
      <Lines lines={["Find someone", "you can talk to."]} />
      <div className={s.split}>
        <div>
          {PEOPLE.map((d, i) => (
            <button key={d.name} className={`${s.person} ${i === active ? s.on : ""}`} aria-pressed={i === active} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}>
              <span>{d.name}</span><small>{d.focus}</small>
            </button>
          ))}
        </div>
        <div className={s.portrait}>
          <AnimatePresence initial={false}>
            <motion.div key={x.name} initial={{ clipPath: "circle(0% at 50% 100%)" }} animate={{ clipPath: "circle(150% at 50% 100%)" }} exit={{ opacity: 0.99 }} transition={{ duration: 0.8, ease: [0.7, 0, 0.2, 1] }}>
              <b>{x.initials}</b><p>{x.note}</p>
              <Link href={BOOK} className={s.btn}>Book a Consultation</Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Consultation() {
  const ref = useRef(null);
  const [video, setVideo] = useState(true);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(p, [0, 1], [0.7, 1]);
  const rotateX = useTransform(p, [0, 1], [28, 0]);
  return (
    <section className={s.section}>
      <Lines lines={["Face to face,", "or voice alone."]} />
      <motion.div ref={ref} className={`${s.call} ${s.still}`} style={{ scale, rotateX, transformPerspective: 1200 }}>
        {video ? (
          <div className={s.figures} role="img" aria-label="Illustration of a video consultation"><i /><i /></div>
        ) : (
          <div className={s.wave} role="img" aria-label="Illustration of an audio consultation">
            {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 9) * -0.17}s` }} />)}
          </div>
        )}
        <div className={s.toggle}>
          <button aria-pressed={video} onClick={() => setVideo(true)}>Video</button>
          <button aria-pressed={!video} onClick={() => setVideo(false)}>Audio</button>
        </div>
      </motion.div>
    </section>
  );
}

export default function SakoonHome() {
  useSmoothScroll();
  return (
    <MotionConfig reducedMotion="user">
      <main className={s.root}>
        <nav>
          <Link href="/" className={s.logo}>
            <img src="/sakoon_logo.jfif" alt="" />
            <span>Sakoon</span>
          </Link>
          <a href="#how">How it works</a>
          <Link href={LOGIN}>Log in</Link>
        </nav>
        <Hero />
        <section className={`${s.section} ${s.intro}`}>
          <ScrollWords text="Life can get loud. Sakoon gives you a place to slow down, say what is on your mind and work through it with a psychologist." />
        </section>
        <How />
        <People />
        <Consultation />
        <section className={`${s.section} ${s.trust}`}>
          <Lines lines={["Your story", "stays yours."]} />
          {TRUST.map(([title, text]) => (
            <div key={title} className={s.rule}>
              <motion.hr className={s.still} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
              <h3>{title}</h3><p>{text}</p>
            </div>
          ))}
        </section>
        <section className={`${s.section} ${s.final}`}>
          <Lines lines={["Take one quiet", "step today."]} />
          <Buttons />
          <small>Sakoon is not an emergency service. If you are in immediate danger, call your local emergency number.</small>
        </section>
      </main>
    </MotionConfig>
  );
}
