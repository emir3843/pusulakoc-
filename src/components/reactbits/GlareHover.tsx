"use client";

import React from "react";

interface GlareHoverProps {
  children: React.ReactNode;
  className?: string;
}

export function GlareHover({ children, className = "" }: GlareHoverProps) {
  return <div className={className}>{children}</div>;
}
