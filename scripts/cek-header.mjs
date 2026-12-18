const target = process.env.TARGET ?? "http://localhost:3000/";

const headerWajib = [
  "content-security-policy",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
];

const res = await fetch(target);
let gagal = 0;

for (const nama of headerWajib) {
  if (res.headers.has(nama)) {
    console.log(`OK ${nama}`);
  } else {
    console.log(`HILANG ${nama}`);
    gagal++;
  }
}

if (res.headers.has("x-powered-by")) {
  console.log(`BOCOR x-powered-by: ${res.headers.get("x-powered-by")}`);
  gagal++;
}

process.exit(gagal ? 1 : 0);
