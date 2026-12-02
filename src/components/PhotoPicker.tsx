import { useEffect, useState } from "react";
import { secondaryBtn } from "../lib/ui";

const MAX_FILES = 10;
const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const keyOf = (f: File) => `${f.name}-${f.size}-${f.lastModified}`;

// Each thumbnail makes and cleans up its own preview URL.
function Thumb({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? <img src={url} alt={file.name} className="aspect-[3/2] w-full rounded object-cover" /> : <div className="aspect-[3/2] w-full rounded bg-stone-100" />;
}

export default function PhotoPicker({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [error, setError] = useState<string | null>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const problems: string[] = [];
    const next = [...files];
    for (const f of Array.from(list)) {
      if (next.some((n) => keyOf(n) === keyOf(f))) continue; // same photo chosen twice
      if (!TYPES.includes(f.type)) problems.push(`${f.name} is not a JPG, PNG or WebP image.`);
      else if (f.size > MAX_MB * 1024 * 1024) problems.push(`${f.name} is larger than ${MAX_MB} MB.`);
      else if (next.length >= MAX_FILES) {
        problems.push(`You can add up to ${MAX_FILES} photos.`);
        break;
      } else next.push(f);
    }
    onChange(next);
    setError(problems.length > 0 ? problems.join(" ") : null);
  }

  return (
    <div>
      <label className={`${secondaryBtn} inline-block cursor-pointer focus-within:outline-2 focus-within:outline-teal-700`}>
        Choose photos
        <input
          type="file"
          multiple
          accept={TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = ""; // lets the same file be chosen again after removing it
          }}
        />
      </label>
      <span className="ml-3 text-xs text-stone-500">JPG, PNG or WebP, up to {MAX_MB} MB each, {files.length} of {MAX_FILES} added</span>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}

      {files.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {files.map((file, i) => (
            <li key={keyOf(file)} className="text-xs">
              <Thumb file={file} />
              <div className="mt-1 flex items-center justify-between gap-1">
                {i === 0 ? (
                  <span className="font-medium text-teal-800">Cover</span>
                ) : (
                  <button type="button" onClick={() => onChange([file, ...files.filter((f) => f !== file)])} className="text-teal-800 hover:underline">
                    Make cover
                  </button>
                )}
                <button type="button" onClick={() => onChange(files.filter((f) => f !== file))} className="text-red-700 hover:underline" aria-label={`Remove ${file.name}`}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}