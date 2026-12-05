#!/usr/bin/env bash
# Promote one prior successful production Pages deployment onto zo.fyi.
# One argument: the deployment id (full UUID or the 8+ hex prefix used in the docs).
#
# This is the Cloudflare Pages rollback API, the same host, account, and token
# Wrangler uses from scripts/env-sync.mjs:
#   POST /client/v4/accounts/{account}/pages/projects/zo2/deployments/{id}/rollback
# A preview deployment is refused. zo.fyi is never pointed at a preview.
set -euo pipefail

if [[ $# -ne 1 || -z "${1:-}" ]]; then
  echo "usage: scripts/rollback.sh <deploy-id>" >&2
  exit 1
fi

: "${CLOUDFLARE_ACCOUNT_ID:?CLOUDFLARE_ACCOUNT_ID is required}"
: "${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN is required}"

exec python3 - "$1" << 'PY'
import json, os, sys, urllib.error, urllib.request

short = sys.argv[1].strip().lower()
account = os.environ["CLOUDFLARE_ACCOUNT_ID"]
token = os.environ["CLOUDFLARE_API_TOKEN"]
project = "zo2"
api = f"https://api.cloudflare.com/client/v4/accounts/{account}/pages/projects/{project}"

def call(path, method="GET", body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        api + path,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            payload = json.load(res)
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", "replace")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {"success": False, "errors": [{"message": raw[:400]}]}
        messages = "; ".join(item.get("message", "") for item in payload.get("errors") or []) or raw[:400]
        raise SystemExit(f"Pages API {method} {path} failed ({err.code}): {messages}")
    if not payload.get("success", True) and payload.get("errors"):
        messages = "; ".join(item.get("message", "") for item in payload["errors"])
        raise SystemExit(f"Pages API {method} {path} failed: {messages}")
    return payload.get("result")

def matches(deployment):
    ident = (deployment.get("id") or "").lower()
    url = (deployment.get("url") or "").lower()
    host = url.split("//", 1)[-1].split(".", 1)[0]
    return ident == short or ident.startswith(short) or host == short or host.startswith(short)

def find():
    if len(short) < 8 or any(ch not in "0123456789abcdef-" for ch in short):
        raise SystemExit(f"deploy id must be a UUID or an 8+ hex prefix, got {short!r}")
    found = []
    for env in ("production", "preview"):
        page = 1
        total = 1
        while page <= total:
            result = call(f"/deployments?env={env}&per_page=25&page={page}")
            # The list endpoint returns the array as `result`. call() already unwrapped it.
            rows = result if isinstance(result, list) else []
            # result_info is stripped by call(); page until a short page.
            found.extend(row for row in rows if matches(row))
            if found:
                return found
            if len(rows) < 25:
                break
            page += 1
            total = page
            if page > 50:
                break
    return found

hits = find()
if not hits:
    raise SystemExit(f"no zo2 deployment matches {short}")
if len(hits) > 1:
    raise SystemExit("more than one deployment matches: " + ", ".join(row["id"] for row in hits))

deployment = hits[0]
ident = deployment["id"]
env = deployment.get("environment")
stage = deployment.get("latest_stage") or {}
aliases = deployment.get("aliases") or []
print(f"deployment {ident} environment={env} stage={stage.get('name')}:{stage.get('status')} url={deployment.get('url')}")

if env != "production":
    raise SystemExit(f"refusing {ident}: it is a {env} deployment. zo.fyi is not pointed at a preview.")
if stage.get("name") != "deploy" or stage.get("status") != "success":
    raise SystemExit(f"refusing {ident}: rollback only promotes a successful production deploy (stage {stage.get('name')}:{stage.get('status')}).")

live = [alias for alias in aliases if "zo.fyi" in alias]
if live:
    print(f"already production. zo.fyi aliases: {', '.join(live)}")
    raise SystemExit(0)

promoted = call(f"/deployments/{ident}/rollback", "POST", {})
promoted_aliases = promoted.get("aliases") or []
print(f"promoted {promoted.get('id')} url={promoted.get('url')}")
print("aliases: " + ", ".join(promoted_aliases))
if not any("zo.fyi" in alias for alias in promoted_aliases):
    raise SystemExit("rollback returned but zo.fyi is not on the new deployment")
PY
