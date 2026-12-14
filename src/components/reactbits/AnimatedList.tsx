"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

interface AnimatedListProps {
  children: React.ReactNode[];
  className?: string;
}

export function AnimatedList({ children, className = "" }: AnimatedListProps) {
  const reduced = useReducedMotion();

  return (
    <div className={className}>
      {children.map((child, idx) =>
        reduced ? (
          <div key={idx}>{child}</div>
        ) : (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{ duration: 0.35, delay: idx * 0.06, ease: "easeOut" }}
          >
            {child}
          </motion.div>
        )
      )}
    </div>
  );
}
