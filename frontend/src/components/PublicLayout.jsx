import React from "react";

export default function PublicLayout({ title, subtitle, rightSlot, children }) {
  return (
    <div className="container">
      <div className="card">
        {/* Header groups page identity (title/subtitle) and optional right-side branding/content */}
        <div className="authHeaderRow">
          <div style={{ minWidth: 0 }}>
            {/* Title uses shared typography class for consistent sizing across public pages */}
            <h1 className="h1" style={{ marginBottom: 6 }}>
              {title}
            </h1>

            {/* Subtitle is conditional so pages can omit it without leaving empty spacing */}
            {subtitle && <p className="p">{subtitle}</p>}
          </div>

          {/* rightSlot allows pages (Login/Register) to inject logo without coupling layout to assets */}
          {rightSlot ? <div className="authHeaderRight">{rightSlot}</div> : null}
        </div>

        {/* children renders the page-specific form and supporting links */}
        {children}
      </div>
    </div>
  );
}