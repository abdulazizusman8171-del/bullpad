import "server-only";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export const serverConfig = {
  rpc: () => process.env.SOLANA_RPC || process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.mainnet-beta.solana.com",
  pinataJwt: () => required("PINATA_JWT"),
  adminToken: () => required("ADMIN_TOKEN"),
  priorityFeeSol: () => Number(process.env.PRIORITY_FEE_SOL || "0.0005"),
};
