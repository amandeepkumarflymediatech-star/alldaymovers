import React from "react";

export function JsonLd({ schemas }: { schemas: Array<Record<string, unknown>> }) {
  if (!schemas || schemas.length === 0) return null;

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          data-adm-jsonld="ssr"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
