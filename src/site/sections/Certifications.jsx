import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useContent, formatMonth, isExpired } from "../content.js";
import { Img, Section } from "../components/ui.jsx";
import Lightbox from "../components/Lightbox.jsx";

function Validity({ cert }) {
  if (!cert.expiryDate) return cert.issueDate ? <>Issued {formatMonth(cert.issueDate)}</> : null;
  return isExpired(cert.expiryDate) ? (
    <span className="text-warn">Expired {formatMonth(cert.expiryDate)}</span>
  ) : (
    <>Valid until {formatMonth(cert.expiryDate)}</>
  );
}

export default function Certifications() {
  const { certifications } = useContent();
  const [open, setOpen] = useState(null);
  const featured = certifications.filter((c) => c.featured);
  const others = certifications.filter((c) => !c.featured);
  const images = featured.filter((c) => c.image).map((c) => ({ src: c.image, alt: c.name }));

  return (
    <Section id="certifications" title="Certifications" intro="Credential IDs can be checked on the issuer's verification page.">
      {featured.length > 0 && (
        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {featured.map((c) => (
            <li key={c.id}>
              {c.image && (
                <button type="button" onClick={() => setOpen(images.findIndex((i) => i.src === c.image))} aria-label={`View certificate: ${c.name}`} className="block w-full overflow-hidden rounded border border-line">
                  <Img src={c.image} alt="" ratio="1.414/1" />
                </button>
              )}
              <h3 className="mt-4 font-medium">{c.name}</h3>
              <p className="mt-1 text-sm text-fog">
                {c.issuer}. <Validity cert={c} />
              </p>
              {(c.credentialId || c.verifyUrl) && (
                <p className="mt-1 text-sm text-fog">
                  {c.credentialId && <span className="break-all">ID {c.credentialId}</span>}
                  {c.verifyUrl && (
                    <a href={c.verifyUrl} target="_blank" rel="noopener noreferrer" className="link ml-3 inline-flex items-center gap-1">
                      Verify <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <div className={featured.length ? "mt-14" : ""}>
          <h3 className="text-sm font-medium">Other certifications and training</h3>
          <ul className="mt-3 divide-y divide-line/70 border-y border-line/70 text-sm">
            {others.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
                <span>
                  {c.name} <span className="text-fog">({c.issuer})</span>
                </span>
                <span className="text-fog">
                  <Validity cert={c} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </Section>
  );
}
