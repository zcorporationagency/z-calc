# Hash utilities

Z-CALC provides local checksum helpers through Node.js `crypto`; there is no new package dependency.

## Terminal commands

```text
hash text "hello world"
hash text "hello world" --alg sha512
hash file "backup file.zip"
hash verify "backup file.zip" sha256:<hex-digest>
hash algorithms
```

The default is SHA-256. The algorithm list is filtered against the current Node.js/OpenSSL runtime and may include SHA-384, SHA-512, SHA3-256, SHA3-512, and BLAKE2b-512. MD5 and SHA-1 are excluded. File checksums are computed as a stream, so the file is not buffered in full. A failed checksum verification returns a non-zero CLI exit code.

## JavaScript API

```js
const Hash = require('./utils/hash');

const textDigest = Hash.hashText('hello world');
console.log(textDigest.digest); // sha256:<hex>
console.log(Hash.verifyText('hello world', textDigest.digest)); // true

const fileDigest = await Hash.hashFile('./backup file.zip');
const isIntact = await Hash.verifyFile('./backup file.zip', fileDigest.digest);

const messageMac = Hash.hmac('important message', process.env.APP_HMAC_KEY);
const authentic = Hash.verifyHmac('important message', process.env.APP_HMAC_KEY, messageMac.digest);
```

`hashText`/`hashBuffer` return `{ algorithm, hex, digest, bytes }`. `hashFile`/`hashStream` return the same shape asynchronously. `verifyText`, `verifyBuffer`, `verifyFile`, and `verifyHmac` return a boolean or throw for malformed inputs/unsupported algorithms. The digest may be passed as raw hex or as `algorithm:hex`.

## Security notes

- A plain hash detects accidental corruption only when the expected digest comes from a trusted source. An attacker who can replace both a file and its checksum can replace both consistently.
- Use HMAC when the digest must authenticate a message with a shared secret. Keep the HMAC key separate from the data and do not commit it to source control.
- Do not use a fast general-purpose hash as a password-storage scheme. Passwords require a dedicated password KDF with per-password salts and appropriate work factors; this utility intentionally does not add password handling.
- Digest equality uses Node.js `crypto.timingSafeEqual` after validating the hex representation and length.
## Integrity Guardian

For a project-wide signed baseline, use `guardian init`, `guardian verify`, and `guardian baseline` in the Z-CALC CLI. Guardian uses SHA-256 per file plus an Ed25519 signature over a canonical manifest. The trusted key pair is stored outside the project tree by default. See [`integrity-guardian.md`](integrity-guardian.md) for scan exclusions, setup, and threat-model notes.
