import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

function Thumb({ uri, onRemove }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let active = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
      .then((res) => {
        if (active) setUrl(res.signed_url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [uri]);

  return (
    <div className="relative h-20 w-20 overflow-hidden rounded-xl border bg-secondary/50">
      {url && <Image src={url} alt="Foto de la revisión" className="h-full w-full" fittingType="fill" />}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(uri)}
          title="Quitar foto"
          className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export default function InspectionPhotos({ uris = [], onRemove }) {
  if (!uris.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {uris.map((uri) => (
        <Thumb key={uri} uri={uri} onRemove={onRemove} />
      ))}
    </div>
  );
}