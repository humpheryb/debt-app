// src/components/ui/card.jsx
import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function Card({ className, children }) {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardContent({ className, children }) {
  return <div className={cn("p-4 sm:p-6", className)}>{children}</div>;
}
