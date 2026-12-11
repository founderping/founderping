#!/usr/bin/env bash
# Builds the library and publishes it to Maven Central as app.founderping:widget,
# at the version of the release tag HEAD is on: vX.Y.Z publishes X.Y.Z. The
# same tag is the iOS, CLI, and React Native release, so they never drift apart:
#
#   git tag vX.Y.Z && git push origin vX.Y.Z
#   ./publish.sh          # interactive (reads publish.env + signing-key.asc)
#   ./publish.sh --yes    # non-interactive CI mode (reads env / GitHub Secrets)
#
# Local runs read two gitignored files next to this script (publish.env and
# signing-key.asc). CI runs can supply MAVEN_CENTRAL_USERNAME,
# MAVEN_CENTRAL_PASSWORD, SIGNING_KEY, and SIGNING_KEY_PASSWORD via environment
# variables instead.
set -euo pipefail
cd "$(dirname "$0")"

CENTRAL_API=https://central.sonatype.com/api/v1/publisher
BUNDLE=founderping/build/central/bundle.zip
POLL_SECONDS=5

fail() { echo "$*" >&2; exit 1; }

auto_publish=0
if [[ ${AUTO_PUBLISH:-0} == 1 ]]; then
  auto_publish=1
fi
for arg in "$@"; do
  case "$arg" in
    --yes|-y) auto_publish=1 ;;
    -h|--help)
      echo "Usage: ./publish.sh [--yes]"
      exit 0
      ;;
    *) fail "Unknown option: $arg" ;;
  esac
done

# A tree with changes would publish code no tag holds, and a tag missing from
# GitHub is no iOS or CLI release.
tag=$(git describe --tags --exact-match --match 'v[0-9]*' --dirty 2>/dev/null) ||
  fail "HEAD is on no release tag: tag it first (git tag vX.Y.Z)"
[[ $tag != *-dirty ]] || fail "The tree has uncommitted changes, which ${tag%-dirty} does not hold"
git ls-remote --exit-code --tags origin "refs/tags/$tag" >/dev/null ||
  fail "$tag is not on origin: push it first (git push origin $tag)"
version=${tag#v}

# Idempotency guard: if this exact version is already live on Maven Central,
# re-running CI (or retrying the npm job later) succeeds instead of failing Portal upload.
maven_pom_url="https://repo1.maven.org/maven2/app/founderping/widget/$version/widget-$version.pom"
if curl -sfI "$maven_pom_url" >/dev/null 2>&1; then
  echo "app.founderping:widget:$version is already live on Maven Central ($maven_pom_url); skipping upload."
  exit 0
fi

command -v gpg >/dev/null || fail "gpg not found: install GnuPG, which signs the release"
if [[ -f publish.env ]]; then
  . ./publish.env
fi
for name in MAVEN_CENTRAL_USERNAME MAVEN_CENTRAL_PASSWORD SIGNING_KEY_PASSWORD; do
  [[ -n ${!name:-} ]] || fail "$name is empty (set it in publish.env or environment)"
done
if [[ ! -f signing-key.asc && -z ${SIGNING_KEY:-} ]]; then
  fail "Provide signing-key.asc next to publish.sh or SIGNING_KEY in environment"
fi

# gpg signs from a keyring that exists for this build only; the short path keeps
# gpg-agent's socket under the length limit on macOS and configures loopback
# pinentry for headless CI runners.
gnupg_home=$(mktemp -d /tmp/founderping-gnupg.XXXXXX)
chmod 700 "$gnupg_home"
drop_keyring() {
  gpgconf --homedir "$gnupg_home" --kill gpg-agent 2>/dev/null || true
  rm -rf "$gnupg_home"
}
trap drop_keyring EXIT
printf 'pinentry-mode loopback\n' > "$gnupg_home/gpg.conf"
printf 'allow-loopback-pinentry\n' > "$gnupg_home/gpg-agent.conf"
if [[ -f signing-key.asc ]]; then
  gpg --homedir "$gnupg_home" --batch --quiet --pinentry-mode loopback --passphrase-fd 0 \
    --import signing-key.asc <<<"$SIGNING_KEY_PASSWORD"
else
  key_file="$gnupg_home/key.asc"
  (
    umask 077
    printf '%s\n' "$SIGNING_KEY" > "$key_file"
  )
  gpg --homedir "$gnupg_home" --batch --quiet --pinentry-mode loopback --passphrase-fd 0 \
    --import "$key_file" <<<"$SIGNING_KEY_PASSWORD"
  rm -f "$key_file"
fi

# No daemon, so the passphrase doesn't stay behind in a background JVM; no
# stdin, so Gradle can't swallow the answer to the prompt below.
SIGNING_GNUPG_HOME=$gnupg_home SIGNING_KEY_PASSWORD=$SIGNING_KEY_PASSWORD \
  ./gradlew --no-daemon -PreleaseVersion="$version" \
  :founderping:clean :founderping:test :founderping:lintRelease :founderping:centralBundle </dev/null
drop_keyring

auth=$(printf '%s:%s' "$MAVEN_CENTRAL_USERNAME" "$MAVEN_CENTRAL_PASSWORD" | base64 | tr -d '\n')

# The token reaches curl on stdin rather than argv, where `ps` would show it.
central() {
  printf 'header = "Authorization: Bearer %s"\n' "$auth" |
    curl --config - --silent --show-error --fail-with-body "$@"
}

# Polls until the deployment reaches state $1, leaving the last response in $status.
wait_for() {
  local state shown=
  while :; do
    status=$(central -X POST "$CENTRAL_API/status?id=$deployment")
    state=$(sed -n 's/.*"deploymentState" *: *"\([A-Z_]*\)".*/\1/p' <<<"$status")
    [[ $state == "$shown" ]] || { echo "  $state"; shown=$state; }
    [[ $state == FAILED ]] && fail "Deployment failed: $status"
    [[ $state == "$1" ]] && return
    sleep "$POLL_SECONDS"
  done
}

deployment=$(central -X POST -F "bundle=@$BUNDLE" "$CENTRAL_API/upload?publishingType=USER_MANAGED") ||
  fail "Upload failed: $deployment"
echo "Uploaded as deployment $deployment"
wait_for VALIDATED

purls=$(grep -o 'pkg:maven/[^"]*' <<<"$status" | paste -sd ' ' -)
if (( auto_publish == 0 )); then
  answer=
  read -r -p "Publish $purls to Maven Central? This can never be undone. [y/N] " answer || true
  [[ $answer == [yY] ]] || {
    echo "Not published. It waits at https://central.sonatype.com/publishing/deployments to be published or dropped."
    exit 0
  }
else
  echo "Auto-publishing $purls to Maven Central (--yes)."
fi

central -X POST "$CENTRAL_API/deployment/$deployment"
echo "Publishing, which can take half an hour. Ctrl-C is safe: it carries on at the Portal."
wait_for PUBLISHED
echo "Published: $purls"

if (( auto_publish == 1 )); then
  echo "Waiting for Maven Central CDN propagation ($maven_pom_url)..."
  for ((attempt = 1; attempt <= 60; attempt++)); do
    if curl -sfI "$maven_pom_url" >/dev/null 2>&1; then
      echo "Maven Central artifact is live on repo1.maven.org."
      exit 0
    fi
    echo "  attempt $attempt/60: not yet available on repo1.maven.org; sleeping 15s..."
    sleep 15
  done
  fail "Timed out waiting for $maven_pom_url to become available on repo1.maven.org"
fi
