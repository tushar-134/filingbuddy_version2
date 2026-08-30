import React from "react";
import logoLight from "../../assets/logo-light.png";

const logoDark = "https://filingbuddy.global/admin/assets/images/uploads/logo/logo2.svg";

/**
 * Logo component supporting light/bright logo for deep blue backgrounds
 * and darker logo for lighter or white backgrounds.
 */
export default function Logo({ variant = "light", className = "h-8 w-auto", alt = "Filing Buddy", ...props }) {
  const isDeepBlue = variant === "light" || variant === "deep-blue" || variant === "dark-bg";
  const src = isDeepBlue ? logoLight : logoDark;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={(e) => {
        e.target.src = src;
      }}
      {...props}
    />
  );
}
