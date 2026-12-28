"use client";
import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Lenis from "lenis";
import s from "./sakoon.module.css";

export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.09 });
    return () => lenis.destroy();
  }, []);
}

// Heading that rises line by line from behind a mask.
export function Lines({ lines, as: Tag = "h2", onLoad }) {
  const when = onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.6 } };
  return (
    <Tag>
      <motion.span className={s.block} initial="hide" {...when} transition={{ staggerChildren: 0.12 }}>
        {lines.map((line) => (
          <span key={line} className={s.mask}>
            <motion.span className={`${s.block} ${s.still}`} variants={{ hide: { y: "110%" }, show: { y: 0 } }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
              {line}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return <motion.span className={s.still} style={{ opacity }}>{children} </motion.span>;
}

export function ScrollWords({ text }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={s.words}>
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>
      ))}
    </p>
  );
}
