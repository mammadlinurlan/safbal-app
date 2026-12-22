"use client";

import { useRef } from "react";
import Image from "next/image";
import BeePerch from "./BeePerch";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/*
  The apiary in the mountains, seen through a window between two supers.
  The picture is taller than its frame and drifts slower than the page (transform only).
*/
export default function Landscape() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-9%", "9%"]);

  return (
    <div
      ref={ref}
      className="relative z-[1] overflow-hidden border-t-[12px] border-tar h-[88vw] sm:h-[48vw] max-h-[680px] min-h-[300px] bg-sema"
    >
      <motion.div className="absolute inset-x-0 -top-[12%] h-[124%] will-change-transform" style={reduce ? undefined : { y }}>
        <Image
          src="/parallax/dag.jpeg"
          alt="Talış dağlarında, çəmənlikdə düzülmüş rəngli arı qutuları — illüstrasiya"
          fill
          sizes="100vw"
          className="object-cover object-[76%_55%]"
        />
      </motion.div>
      <BeePerch className="absolute left-[30%] top-[24%] w-32 sm:w-64" yaw={0.7} />
    </div>
  );
}
