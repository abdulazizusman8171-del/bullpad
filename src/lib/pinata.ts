import "server-only";
import { serverConfig } from "./server-config";

/** Uploads a file to IPFS via Pinata and returns a gateway URL. */
async function pin(file: Blob, filename: string): Promise<string> {
  const form = new FormData();
  form.append("network", "public");
  form.append("file", file, filename);
  const res = await fetch("https://uploads.pinata.cloud/v3/files", {
    method: "POST",
    headers: { Authorization: `Bearer ${serverConfig.pinataJwt()}` },
    body: form,
  });
  if (!res.ok) throw new Error(`IPFS upload failed (${res.status})`);
  const json = (await res.json()) as { data?: { cid?: string } };
  const cid = json.data?.cid;
  if (!cid) throw new Error("IPFS upload returned no CID");
  return `https://ipfs.io/ipfs/${cid}`;
}

export async function uploadImage(image: Blob, filename = "image.png") {
  return pin(image, filename);
}

export async function uploadMetadata(meta: {
  name: string;
  symbol: string;
  description: string;
  image: string;
  website?: string;
  twitter?: string;
  telegram?: string;
}) {
  const blob = new Blob([JSON.stringify(meta)], { type: "application/json" });
  return pin(blob, "metadata.json");
}
