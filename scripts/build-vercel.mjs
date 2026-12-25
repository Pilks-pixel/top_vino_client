import { mkdir, writeFile } from "node:fs/promises";

const candidateBackend = new URL(process.env.CANDIDATE_BACKEND_ORIGIN ?? "");

if (
  candidateBackend.protocol !== "https:" ||
  candidateBackend.href !== `${candidateBackend.origin}/`
) {
  throw new Error("CANDIDATE_BACKEND_ORIGIN must be an HTTPS origin.");
}

const backend = candidateBackend.origin;
const apiHeaders = {
  "x-vercel-enable-rewrite-caching": "0",
  "Cache-Control": "private, no-store",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

const output = ".vercel/output";
await mkdir(output, { recursive: true });
await writeFile(
  `${output}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        {
          src: "^/api/auth(/.*)?$",
          dest: `${backend}/api/auth$1`,
          headers: apiHeaders,
        },
        { src: "^/api(?:/(.*))?$", dest: `${backend}/$1`, headers: apiHeaders },
        { handle: "filesystem" },
        {
          src: "^/(?!api(?:/|$)).*$",
          dest: "/index.html",
          methods: ["GET", "HEAD"],
        },
      ],
    },
    null,
    2,
  ) + "\n",
);
